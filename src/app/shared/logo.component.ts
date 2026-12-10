import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-logo',
  standalone: true,
  template: `
    <div class="brand" [class.row]="inline">
      <img [style.width.px]="size" [style.height.px]="size" src="assets/logo.svg" alt="E-Wallet" />
      @if (showName) {
        <div class="text">
          <h1>E-Wallet</h1>
          @if (tagline) {
            <p>{{ tagline }}</p>
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      .brand {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        gap: 14px;
      }
      .brand.row {
        flex-direction: row;
        text-align: left;
      }
      img {
        border-radius: 24%;
        box-shadow: var(--app-shadow);
      }
      h1 {
        margin: 0;
        font-size: 28px;
        font-weight: 800;
        letter-spacing: -0.5px;
        color: var(--ion-color-primary);
      }
      p {
        margin: 4px 0 0;
        font-size: 14px;
        color: var(--ion-color-medium);
      }
    `
  ]
})
export class LogoComponent {
  @Input() size = 88;
  @Input() showName = true;
  @Input() inline = false;
  @Input() tagline = '';
}
