import { Injectable, computed, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { Backend } from '../backend/backend';
import { Reminder, ReminderInput } from '../models/models';

@Injectable({ providedIn: 'root' })
export class RemindersService {
  private readonly backend = inject(Backend);
  private sub?: Subscription;
  private uid = '';

  readonly reminders = signal<Reminder[]>([]);
  readonly loading = signal(true);
  readonly pending = computed(() => this.reminders().filter((r) => !r.done).sort((a, b) => a.dueAt - b.dueAt));
  readonly completed = computed(() => this.reminders().filter((r) => r.done).sort((a, b) => b.dueAt - a.dueAt));
  readonly dueCount = computed(() => this.pending().filter((r) => r.dueAt <= Date.now() + 86400000).length);

  start(uid: string): void {
    this.stop();
    this.uid = uid;
    this.loading.set(true);
    this.sub = this.backend.watch<Reminder>(`users/${uid}/reminders`).subscribe({
      next: (list) => {
        this.reminders.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.reminders.set([]);
        this.loading.set(false);
      }
    });
  }

  stop(): void {
    this.sub?.unsubscribe();
    this.reminders.set([]);
    this.uid = '';
  }

  create(input: ReminderInput): Promise<string> {
    return this.backend.add(`users/${this.uid}/reminders`, { ...input, createdAt: Date.now() });
  }

  update(id: string, input: ReminderInput): Promise<void> {
    return this.backend.update(`users/${this.uid}/reminders/${id}`, input);
  }

  async toggleDone(reminder: Reminder): Promise<void> {
    if (!reminder.done && reminder.repeat !== 'none') {
      await this.backend.update(`users/${this.uid}/reminders/${reminder.id}`, { dueAt: this.nextDue(reminder) });
      return;
    }
    await this.backend.update(`users/${this.uid}/reminders/${reminder.id}`, { done: !reminder.done });
  }

  remove(id: string): Promise<void> {
    return this.backend.remove(`users/${this.uid}/reminders/${id}`);
  }

  private nextDue(r: Reminder): number {
    const d = new Date(r.dueAt);
    if (r.repeat === 'monthly') d.setMonth(d.getMonth() + 1);
    else d.setFullYear(d.getFullYear() + 1);
    return d.getTime();
  }
}
