import { Component, Input } from '@angular/core';
import type { ElementalElement } from './theme';

/** An optional, decorative material study for the active element. */
@Component({
  selector: 'em-scene',
  templateUrl: './scene.html',
  host: {
    'class': 'em-scene',
    '[attr.data-scene]': 'element',
    'aria-hidden': 'true',
  },
})
export class EmSceneComponent {
  @Input({ required: true }) element!: ElementalElement;
}
