import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-avatar',
  standalone: true,
  template: `
    <div class="av" [style.width.px]="size" [style.height.px]="size" [style.font-size.px]="size * 0.36">
      @if (photo) {
        <img [src]="photo" alt="Foto de perfil" />
      } @else {
        {{ initials }}
      }
    </div>
  `,
  styles: [
    `
      .av {
        border-radius: 50%;
        display: grid;
        place-items: center;
        font-weight: 800;
        color: #fff;
        background: var(--app-gradient);
        overflow: hidden;
        flex-shrink: 0;
      }
      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }
    `
  ]
})
export class AvatarComponent {
  @Input() photo = '';
  @Input() initials = '?';
  @Input() size = 56;
}
