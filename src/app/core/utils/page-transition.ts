import { Animation, createAnimation } from '@ionic/core';

export const pageTransition = (_: HTMLElement, opts: { enteringEl: HTMLElement; leavingEl?: HTMLElement; direction?: string }): Animation => {
  const back = opts.direction === 'back';
  const easing = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const root = createAnimation().duration(380).easing(easing);
  const enter = createAnimation()
    .addElement(opts.enteringEl)
    .beforeRemoveClass('ion-page-invisible')
    .fromTo('opacity', '0', '1')
    .fromTo('transform', back ? 'translateX(-28px)' : 'translateX(36px)', 'translateX(0)');
  root.addAnimation(enter);
  if (opts.leavingEl) {
    const leave = createAnimation()
      .addElement(opts.leavingEl)
      .fromTo('opacity', '1', '0')
      .fromTo('transform', 'translateX(0)', back ? 'translateX(36px)' : 'translateX(-28px)');
    root.addAnimation(leave);
  }
  return root;
};
