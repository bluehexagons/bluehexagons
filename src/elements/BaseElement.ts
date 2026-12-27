import cssStyles from '../component.css?inline';

// Parse each stylesheet once, however many elements on the page use it.
const styleSheets = new Map<string, CSSStyleSheet>();

function sharedStyleSheet(css: string): CSSStyleSheet {
  let sheet = styleSheets.get(css);
  if (!sheet) {
    sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    styleSheets.set(css, sheet);
  }
  return sheet;
}

export abstract class BaseElement extends HTMLElement {
  protected shadow: ShadowRoot;
  protected contentRoot: HTMLElement;
  
  constructor(...styles: string[]) {
    super();
    this.shadow = this.attachShadow({ mode: 'open' });

    this.contentRoot = document.createElement('div');
    this.contentRoot.style.display = 'inline-block';
    this.contentRoot.setAttribute('data-root', 'content');
    this.shadow.appendChild(this.contentRoot);

    this.shadow.adoptedStyleSheets = [cssStyles, ...styles].map(sharedStyleSheet);
  }

  protected render(node: Node): void {
    this.contentRoot.replaceChildren(node);
  }
}

export const createElementWithClass = <T extends HTMLElement>(tagName: string, className: string): T => {
  const element = document.createElement(tagName) as T;
  element.className = className;
  return element;
};