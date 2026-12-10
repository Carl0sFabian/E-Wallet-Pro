import { Directive, ElementRef, Input, OnChanges, inject } from '@angular/core';

@Directive({ selector: '[appCountUp]', standalone: true })
export class CountUpDirective implements OnChanges {
  @Input('appCountUp') value = 0;
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private shown = 0;
  private frame = 0;

  ngOnChanges(): void {
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const target = Number(this.value) || 0;
    cancelAnimationFrame(this.frame);
    if (reduce || target === this.shown) {
      this.shown = target;
      this.el.nativeElement.textContent = String(target);
      return;
    }
    const from = this.shown;
    const start = performance.now();
    const duration = 700;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      this.shown = Math.round(from + (target - from) * eased);
      this.el.nativeElement.textContent = String(this.shown);
      if (p < 1) this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }
}
