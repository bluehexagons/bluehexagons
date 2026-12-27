import { BaseElement } from './BaseElement';
import styles from './ExpandableSection.css?inline';

let expandableSectionId = 0;

// Measure every section before changing any of them. Alternating between the
// two makes the browser lay out the whole page again for each section.
function updateSections(sections: Iterable<ExpandableSection>) {
  const updates = Array.from(sections, section => section.prepareUpdate());
  for (const update of updates) update?.();
}

const newSections = new Set<ExpandableSection>();
const sectionsByContent = new WeakMap<Element, ExpandableSection>();
const contentObserver = new ResizeObserver(entries => {
  updateSections(entries.flatMap(entry => sectionsByContent.get(entry.target) ?? []));
});

export class ExpandableSection extends BaseElement {
  private toggleButton: HTMLButtonElement | null = null;
  private toggleLabel: HTMLSpanElement | null = null;
  private collapseButton: HTMLButtonElement | null = null;
  private contentContainer: HTMLDivElement | null = null;
  private contentInner: HTMLDivElement | null = null;
  private collapsedLabel = 'Show more';
  private expandedLabel = 'Show less';

  constructor() {
    super(styles);
  }

  connectedCallback() {
    this.collapsedLabel = this.getAttribute('aria-label') || 'Show more';
    this.expandedLabel = this.collapsedLabel.replace(/^Show more/, 'Show less');
    if (!this.toggleButton) this.renderSection();
    this.setExpanded(this.toggleButton?.getAttribute('aria-expanded') === 'true');
    if (this.contentInner) {
      sectionsByContent.set(this.contentInner, this);
      contentObserver.observe(this.contentInner);
    }

    // Settle the page's sections together, before fragment navigation scrolls to one.
    if (!newSections.size) {
      requestAnimationFrame(() => {
        updateSections(newSections);
        newSections.clear();
      });
    }
    newSections.add(this);
  }

  private renderSection() {
    const contentId = `expandable-${++expandableSectionId}`;

    let toggleButton: HTMLButtonElement | null = null;
    let collapseButton: HTMLButtonElement | null = null;
    let contentContainer: HTMLDivElement | null = null;
    let contentInner: HTMLDivElement | null = null;
    this.render(
      <div class="expandable-container">
        <button
          class="expand_toggle"
          type="button"
          aria-expanded="false"
          aria-label={this.collapsedLabel}
          aria-controls={contentId}
          ref={(el: Element) => { toggleButton = el as HTMLButtonElement; }}
          onClick={() => {
            if (this.toggleButton?.getAttribute('aria-expanded') === 'true') this.collapse();
            else this.toggle(true);
          }}
        >
          <span ref={(el: Element) => { this.toggleLabel = el as HTMLSpanElement; }}>{this.collapsedLabel}</span>
          <span class="expand_toggle__icon" aria-hidden="true">↓</span>
        </button>
        <div
          id={contentId}
          class="expandable-content"
          tabindex="-1"
          onFocusin={(event: FocusEvent) => {
            if (!contentContainer || contentContainer.classList.contains('expanded')) return;
            const target = event.composedPath().find(node => node instanceof Element);
            if (!(target instanceof Element)) return;

            const contentBounds = contentContainer.getBoundingClientRect();
            const targetBounds = target.getBoundingClientRect();
            if (contentContainer.scrollTop > 0 || targetBounds.top < contentBounds.top || targetBounds.bottom > contentBounds.bottom) {
              this.reveal();
              target.scrollIntoView({ block: 'nearest' });
            }
          }}
          ref={(el: Element) => {
            contentContainer = el as HTMLDivElement;
          }}
        >
          <div
            class="expandable-content__inner"
            ref={(el: Element) => {
              contentInner = el as HTMLDivElement;
            }}
          >
            <slot></slot>
          </div>
        </div>

        <button
          class="expand_collapse"
          type="button"
          aria-expanded="false"
          aria-controls={contentId}
          hidden
          ref={(el: Element) => { collapseButton = el as HTMLButtonElement; }}
          onClick={() => this.collapse()}
        >
          <span>Collapse section</span><span aria-hidden="true">↑</span>
        </button>
      </div>
    );

    this.toggleButton = toggleButton;
    this.collapseButton = collapseButton;
    this.contentContainer = contentContainer;
    this.contentInner = contentInner;
  }

  toggle(expanded?: boolean) {
    if (!this.toggleButton || !this.contentContainer) return;

    const isExpanded = expanded !== undefined ? expanded : this.toggleButton.getAttribute('aria-expanded') !== 'true';
    this.setExpanded(isExpanded);
    if (isExpanded) {
      this.contentContainer.style.maxHeight = `${this.getContentHeight()}px`;
    } else {
      this.contentContainer.scrollTop = 0;
    }
  }

  // Changes the controls and classes without measuring the page.
  private setExpanded(isExpanded: boolean) {
    if (!this.toggleButton || !this.contentContainer) return;

    this.toggleButton.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');
    this.toggleButton.setAttribute('aria-label', isExpanded ? this.expandedLabel : this.collapsedLabel);
    if (this.toggleLabel) this.toggleLabel.textContent = isExpanded ? this.expandedLabel : this.collapsedLabel;
    if (this.collapseButton) {
      const context = this.collapsedLabel.replace(/^Show more\s*/, '');
      this.collapseButton.setAttribute('aria-label', `Collapse section and return to start${context ? `: ${context}` : ''}`);
      this.collapseButton.setAttribute('aria-expanded', String(isExpanded));
      this.collapseButton.hidden = !isExpanded || this.toggleButton.hidden;
    }
    this.contentContainer.classList.toggle('expanded', isExpanded);
    if (!isExpanded) this.contentContainer.style.maxHeight = '';
  }

  // Fragment navigation and keyboard focus must reveal their destination
  // immediately so the browser scrolls the page instead of the clipped preview.
  reveal() {
    if (!this.contentContainer) return;
    this.toggleImmediately(true);
    this.contentContainer.scrollTop = 0;
  }

  private collapse() {
    this.toggleImmediately(false);
    this.toggleButton?.focus({ preventScroll: true });
    this.toggleButton?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }

  private toggleImmediately(expanded: boolean) {
    if (!this.contentContainer) return;
    const container = this.contentContainer;
    container.style.transition = 'none';
    this.toggle(expanded);
    requestAnimationFrame(() => { container.style.transition = ''; });
  }

  disconnectedCallback() {
    if (this.contentInner) contentObserver.unobserve(this.contentInner);
  }

  /** Measures the content now and returns the changes it calls for, if any. */
  prepareUpdate(): (() => void) | undefined {
    const { toggleButton, contentContainer } = this;
    if (!this.isConnected || !toggleButton || !contentContainer) return;

    const height = this.getContentHeight();
    const hasOverflow = height > this.getPreviewHeight() + 1;
    const wasExpanded = toggleButton.getAttribute('aria-expanded') === 'true';
    const isExpanded = hasOverflow && wasExpanded;
    const scrolled = !isExpanded && contentContainer.scrollTop > 0;
    if (!isExpanded && !wasExpanded && !scrolled && toggleButton.hidden === !hasOverflow) return;

    return () => {
      const activeElement = this.shadow.activeElement;
      const focusedControl = activeElement && (activeElement === toggleButton || activeElement === this.collapseButton);
      contentContainer.classList.toggle('fits-content', !hasOverflow);
      toggleButton.hidden = !hasOverflow;
      this.setExpanded(isExpanded);
      if (isExpanded) contentContainer.style.maxHeight = `${height}px`;
      if (scrolled) contentContainer.scrollTop = 0;
      if (!hasOverflow && focusedControl) contentContainer.focus({ preventScroll: true });
    };
  }

  private getPreviewHeight() {
    if (!this.contentContainer) return 0;
    const value = getComputedStyle(this.contentContainer).getPropertyValue('--preview-height').trim();
    const parsed = Number.parseFloat(value);

    if (value.endsWith('rem')) {
      return parsed * Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    }

    if (value.endsWith('px')) {
      return parsed;
    }

    return this.contentContainer.clientHeight;
  }

  private getContentHeight() {
    if (!this.contentInner) return 0;
    return Math.ceil(Math.max(this.contentInner.scrollHeight, this.contentInner.getBoundingClientRect().height)) + 1;
  }
}

customElements.define('expandable-section', ExpandableSection);
