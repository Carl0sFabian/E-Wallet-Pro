import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonTitle,
  IonToolbar,
  ModalController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { closeOutline } from 'ionicons/icons';
import { Reminder, RepeatMode } from '../../core/models/models';
import { CardsService } from '../../core/services/cards.service';
import { RemindersService } from '../../core/services/reminders.service';
import { UiService } from '../../core/services/ui.service';
import { friendlyError } from '../../core/utils/errors';

const pad = (n: number): string => String(n).padStart(2, '0');
export const toLocalInput = (ms: number): string => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

@Component({
  selector: 'app-reminder-form',
  standalone: true,
  imports: [ReactiveFormsModule, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonContent, IonInput, IonSelect, IonSelectOption, IonSpinner],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>{{ reminder ? 'Editar recordatorio' : 'Nuevo recordatorio' }}</ion-title>
        <ion-buttons slot="end">
          <ion-button (click)="close()" aria-label="Cerrar"><ion-icon slot="icon-only" name="close-outline"></ion-icon></ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <form class="page" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="field">
          <ion-input formControlName="title" label="¿Qué quieres recordar?" labelPlacement="floating" fill="outline" maxlength="60" placeholder="Ej. Pagar tarjeta"></ion-input>
          @if (form.controls.title.touched && form.controls.title.invalid) {
            <div class="error-text">Escribe un título</div>
          }
        </div>
        <div class="field">
          <ion-input formControlName="dueAt" type="datetime-local" label="Fecha y hora" labelPlacement="floating" fill="outline"></ion-input>
          @if (form.controls.dueAt.touched && form.controls.dueAt.invalid) {
            <div class="error-text">Elige una fecha</div>
          }
        </div>
        <div class="field">
          <ion-select formControlName="cardId" label="Tarjeta (opcional)" labelPlacement="floating" fill="outline" interface="popover">
            <ion-select-option value="">Ninguna</ion-select-option>
            @for (c of cards.cards(); track c.id) {
              <ion-select-option [value]="c.id">{{ c.alias }} •••• {{ c.number.slice(-4) }}</ion-select-option>
            }
          </ion-select>
        </div>
        <div class="field">
          <ion-select formControlName="repeat" label="Repetir" labelPlacement="floating" fill="outline" interface="popover">
            <ion-select-option value="none">No repetir</ion-select-option>
            <ion-select-option value="monthly">Cada mes</ion-select-option>
            <ion-select-option value="yearly">Cada año</ion-select-option>
          </ion-select>
        </div>
        <div class="field">
          <ion-input formControlName="note" label="Nota (opcional)" labelPlacement="floating" fill="outline" maxlength="120"></ion-input>
        </div>
        <ion-button type="submit" expand="block" [disabled]="busy()">
          @if (busy()) {
            <ion-spinner name="crescent"></ion-spinner>
          } @else {
            Guardar
          }
        </ion-button>
      </form>
    </ion-content>
  `
})
export class ReminderFormComponent implements OnInit {
  private readonly modal = inject(ModalController);
  private readonly reminders = inject(RemindersService);
  readonly cards = inject(CardsService);
  private readonly ui = inject(UiService);
  private readonly fb = inject(FormBuilder);

  @Input() reminder?: Reminder;

  readonly busy = signal(false);
  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(2)]],
    dueAt: [toLocalInput(Date.now() + 86400000), Validators.required],
    cardId: [''],
    repeat: ['none' as RepeatMode],
    note: ['']
  });

  constructor() {
    addIcons({ closeOutline });
  }

  ngOnInit(): void {
    if (this.reminder) {
      const r = this.reminder;
      this.form.setValue({ title: r.title, dueAt: toLocalInput(r.dueAt), cardId: r.cardId, repeat: r.repeat, note: r.note });
    }
  }

  async save(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.busy()) return;
    this.busy.set(true);
    try {
      const f = this.form.getRawValue();
      const dueAt = new Date(f.dueAt).getTime();
      if (!Number.isFinite(dueAt)) throw new Error('fecha');
      const input = { title: f.title.trim(), note: f.note.trim(), cardId: f.cardId, dueAt, repeat: f.repeat, done: this.reminder?.done ?? false };
      if (this.reminder) await this.reminders.update(this.reminder.id, input);
      else await this.reminders.create(input);
      this.ui.success('Recordatorio guardado');
      await this.modal.dismiss(true);
    } catch (e) {
      this.ui.error(friendlyError(e));
    } finally {
      this.busy.set(false);
    }
  }

  close(): void {
    this.modal.dismiss(false);
  }
}
