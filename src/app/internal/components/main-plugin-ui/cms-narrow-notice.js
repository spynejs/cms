import {ViewStream, ChannelPayloadFilter} from 'spyne';

const DISMISSED_KEY = 'spyneCmsNarrowNoticeDismissed';

/**
 * What a window too narrow for the CMS shows in its place: one line that
 * says so. The stylesheet shows it only below $cmsHiddenMax. Dismissing it
 * lasts for the browser tab, so that a page reloading as it is edited does
 * not bring it back.
 */
export class CmsNarrowNotice extends ViewStream {

  constructor(props = {}) {
    props.id = 'cms-narrow-notice';
    props.class = 'cms-narrow-notice';
    props.role = 'status';
    props.dataset = {isCmsItem: 'true'};
    props.template = require('./templates/cms-narrow-notice.tmpl.html');
    super(props);
  }

  addActionListeners() {
    const closeFilter = new ChannelPayloadFilter({
      selector: '.cms-narrow-notice-close'
    });

    return [
      ['CHANNEL_UI_CLICK_EVENT', 'onDismiss', closeFilter]
    ];
  }

  static wasDismissed() {
    try {
      return window.sessionStorage.getItem(DISMISSED_KEY) === 'true';
    } catch (e) {
      return false;
    }
  }

  onDismiss() {
    this.props.el$.addClass('dismissed');

    // a browser may refuse storage; the note then comes back at the next load
    try {
      window.sessionStorage.setItem(DISMISSED_KEY, 'true');
    } catch (e) {
      // nothing to do
    }
  }

  broadcastEvents() {
    return [
      ['.cms-narrow-notice-close', 'click']
    ];
  }

  onRendered() {
    if (CmsNarrowNotice.wasDismissed() === true) {
      this.props.el$.addClass('dismissed');
    }
    this.addChannel('CHANNEL_UI');
  }

}
