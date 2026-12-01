import { Directive, Input } from '@angular/core';

export type ElementalElement = 'light' | 'fire' | 'water' | 'ice' | 'electric' | 'nature' | 'metal';

@Directive({
  selector: '[emTheme]',
  host: {
    'class': 'em-theme',
    '[attr.data-element]': 'emTheme',
    '[attr.data-edge]': 'emEdge ? "on" : "off"',
    '[attr.data-shadow]': 'emShadow ? "on" : "off"',
    '[attr.data-motion]': 'emMotion ? "on" : "off"',
  },
})
export class EmThemeDirective {
  @Input({ required: true }) emTheme!: ElementalElement;
  @Input() emEdge = true;
  @Input() emShadow = true;
  @Input() emMotion = true;
}
