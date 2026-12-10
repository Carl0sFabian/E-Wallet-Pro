import { Injectable, computed, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { Backend } from '../backend/backend';
import { Card, CardInput } from '../models/models';
import { daysToExpiry } from '../utils/card.utils';
import { ActivityService } from './activity.service';

@Injectable({ providedIn: 'root' })
export class CardsService {
  private readonly backend = inject(Backend);
  private readonly activity = inject(ActivityService);
  private sub?: Subscription;
  private uid = '';

  readonly cards = signal<Card[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly active = computed(() => this.cards().filter((c) => !c.frozen).length);
  readonly frozen = computed(() => this.cards().filter((c) => c.frozen).length);
  readonly issuers = computed(() => new Set(this.cards().map((c) => c.issuer.trim().toLowerCase())).size);
  readonly expiringSoon = computed(() =>
    this.cards().filter((c) => {
      const d = daysToExpiry(c.expiry);
      return d !== null && d <= 60;
    })
  );

  start(uid: string): void {
    this.stop();
    this.uid = uid;
    this.loading.set(true);
    this.sub = this.backend.watch<Card>(`users/${uid}/cards`).subscribe({
      next: (list) => {
        this.cards.set(
          [...list].sort((a, b) => Number(b.favorite) - Number(a.favorite) || b.createdAt - a.createdAt)
        );
        this.error.set('');
        this.loading.set(false);
      },
      error: (e) => {
        this.cards.set([]);
        this.error.set(e?.code === 'permission-denied' ? 'No tienes permiso para ver tus tarjetas' : 'No se pudieron cargar tus tarjetas');
        this.loading.set(false);
      }
    });
  }

  stop(): void {
    this.sub?.unsubscribe();
    this.cards.set([]);
    this.uid = '';
  }

  byId(id: string): Card | undefined {
    return this.cards().find((c) => c.id === id);
  }

  async create(input: CardInput): Promise<string> {
    const id = await this.backend.add(`users/${this.uid}/cards`, { ...input, createdAt: Date.now() });
    await this.activity.log('card_added', `${input.alias} •••• ${input.number.slice(-4)}`);
    return id;
  }

  async update(id: string, input: CardInput): Promise<void> {
    await this.backend.update(`users/${this.uid}/cards/${id}`, input);
    await this.activity.log('card_updated', `${input.alias} •••• ${input.number.slice(-4)}`);
  }

  async setFrozen(card: Card, frozen: boolean): Promise<void> {
    await this.backend.update(`users/${this.uid}/cards/${card.id}`, { frozen });
    await this.activity.log(frozen ? 'card_frozen' : 'card_unfrozen', `${card.alias} •••• ${card.number.slice(-4)}`);
  }

  async setFavorite(card: Card, favorite: boolean): Promise<void> {
    await this.backend.update(`users/${this.uid}/cards/${card.id}`, { favorite });
  }

  async remove(card: Card): Promise<void> {
    await this.backend.remove(`users/${this.uid}/cards/${card.id}`);
    await this.activity.log('card_deleted', `${card.alias} •••• ${card.number.slice(-4)}`);
  }
}
