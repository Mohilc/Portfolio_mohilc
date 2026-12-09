import { describe, expect, it } from 'vitest';
import { InteractiveDrawer } from '../src/ui/InteractiveDrawer.js';
import { createPortfolioStore } from '../src/state/store.js';
import { INTERACTIVE_TRIGGERS } from '../src/world/HouseData.js';

function createMockElement() {
  return {
    innerHTML: '',
    textContent: '',
    classList: {
      toggle() {},
      add() {},
      remove() {},
      contains() {
        return false;
      },
    },
    addEventListener() {},
    querySelector() {
      return createMockElement();
    },
  };
}

describe('Resume & CV Pavilion Drawer', () => {
  it('displays formatted resume overview and download/copy actions without upload or editable paste boxes', () => {
    const bodyEl = createMockElement();
    const store = createPortfolioStore();
    const drawer = new InteractiveDrawer({
      drawerEl: createMockElement(),
      roomTagEl: createMockElement(),
      titleEl: createMockElement(),
      bodyEl,
      closeBtn: createMockElement(),
      store,
    });

    drawer.open({
      id: 'resume-center',
      roomId: 'resume-office',
      title: 'RESUME & CV PAVILION',
      kind: 'resume_center',
    });

    expect(bodyEl.innerHTML).toContain('RESUME &amp; CURRICULUM VITAE');
    expect(bodyEl.innerHTML).toContain('CAREER OVERVIEW &amp; SUMMARY');
    expect(bodyEl.innerHTML).toContain('DOWNLOAD RESUME');
    expect(bodyEl.innerHTML).toContain('COPY RESUME');

    expect(bodyEl.innerHTML).not.toContain('UPLOAD OR PASTE');
    expect(bodyEl.innerHTML).not.toContain('resume-file-input');
    expect(bodyEl.innerHTML).not.toContain('type="file"');
    expect(bodyEl.innerHTML).not.toContain('<textarea');
    expect(bodyEl.innerHTML).not.toContain('EDITABLE &amp; SAVED LOCALLY');
  });

  it('uses visitor-facing view/download prompt wording on the resume-center trigger', () => {
    const trigger = INTERACTIVE_TRIGGERS.find((t) => t.id === 'resume-center');
    expect(trigger).toBeTruthy();
    expect(trigger.prompt).not.toMatch(/upload|paste/i);
  });
});
