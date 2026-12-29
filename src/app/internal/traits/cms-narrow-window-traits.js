import {SpyneTrait} from 'spyne';

/**
 * The CMS is not shown in a window narrower than this many pixels, plus one.
 * The stylesheets hold the same figure as $cmsHiddenMax, in
 * cms-data-panel-narrow.scss and spyne-plugin-json-cms-ui-narrow-notice.scss.
 */
export const CMS_HIDDEN_MAX_WIDTH = 699;

let hiddenQuery;

export class CmsNarrowWindowTraits extends SpyneTrait {

  constructor(context) {
    let traitPrefix = 'cmsNarrow$';
    super(context, traitPrefix);
  }

  /** The one media query that says whether the window is too narrow for the CMS. */
  static cmsNarrow$HiddenQuery() {
    if (hiddenQuery === undefined) {
      hiddenQuery = window.matchMedia(`(max-width: ${CMS_HIDDEN_MAX_WIDTH}px)`);
    }
    return hiddenQuery;
  }

  static cmsNarrow$IsHidden() {
    return CmsNarrowWindowTraits.cmsNarrow$HiddenQuery().matches;
  }

}
