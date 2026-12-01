import { Component, Directive, Input } from '@angular/core';

@Component({
  selector: 'em-surface',
  template: '<ng-content />',
  host: { 'class': 'em-surface' },
})
export class EmSurfaceComponent {}

@Directive({
  selector: 'button[emButton]',
  host: { 'class': 'em-button' },
})
export class EmButtonDirective {}

@Component({
  selector: 'em-spinner',
  template: '<span class="em-spinner__ring" aria-hidden="true"></span><span class="em-visually-hidden">{{ label }}</span>',
  host: { 'class': 'em-spinner', 'role': 'status' },
})
export class EmSpinnerComponent {
  @Input() label = 'Loading';
}

@Component({
  selector: 'em-dots',
  template: '<span aria-hidden="true"></span><span aria-hidden="true"></span><span aria-hidden="true"></span><span class="em-visually-hidden">{{ label }}</span>',
  host: { 'class': 'em-dots', 'role': 'status' },
})
export class EmDotsComponent {
  @Input() label = 'Loading';
}

@Component({
  selector: 'em-progress',
  template: '<span class="em-progress__fill" aria-hidden="true"></span>',
  host: { 'class': 'em-progress', 'role': 'progressbar', '[attr.aria-label]': 'label', '[attr.aria-valuetext]': '"Loading"' },
})
export class EmProgressComponent {
  @Input() label = 'Loading';
}
