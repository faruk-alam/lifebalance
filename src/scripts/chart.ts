import type { Chart as ChartType } from 'chart.js';

let loader: Promise<typeof ChartType> | null = null;

/** Loads only the Chart.js parts needed for a doughnut chart, on demand, so they never block first paint. */
function loadChart(): Promise<typeof ChartType> {
  loader ??= import('chart.js').then(({ Chart, DoughnutController, ArcElement, Tooltip }) => {
    Chart.register(DoughnutController, ArcElement, Tooltip);
    return Chart;
  });
  return loader;
}

export interface Slice {
  label: string;
  value: number;
  color: string;
}

/** Doughnut chart that is created lazily when first visible and updated in place afterwards. */
export class LazyDoughnut {
  private chart: ChartType<'doughnut'> | null = null;
  private pending: Slice[] = [];
  private visible = false;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        observer.disconnect();
        this.visible = true;
        void this.flush();
      }
    });
    observer.observe(canvas);
    document.addEventListener('themechange', () => this.chart?.update());
  }

  update(slices: Slice[]): void {
    this.pending = slices;
    if (this.visible) void this.flush();
  }

  private async flush(): Promise<void> {
    const slices = this.pending;
    const data = {
      labels: slices.map((s) => s.label),
      datasets: [
        {
          data: slices.map((s) => s.value),
          backgroundColor: slices.map((s) => s.color),
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.8)',
        },
      ],
    };
    if (this.chart) {
      this.chart.data = data;
      this.chart.update();
      return;
    }
    const Chart = await loadChart();
    if (this.chart) return;
    this.chart = new Chart(this.canvas, {
      type: 'doughnut',
      data,
      options: {
        responsive: true,
        maintainAspectRatio: true,
        cutout: '58%',
        animation: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? false : { duration: 250 },
        plugins: {
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const minutes = Number(ctx.raw);
                const h = Math.floor(minutes / 60);
                const m = minutes % 60;
                return ` ${ctx.label}: ${h ? `${h} h ` : ''}${m ? `${m} min` : h ? '' : '0 min'}`;
              },
            },
          },
        },
      },
    });
  }
}
