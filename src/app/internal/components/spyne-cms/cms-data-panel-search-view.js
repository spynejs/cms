import {ViewStream} from 'spyne';

/**
 * The search field above the tree. Wiring only: it broadcasts its keys and the
 * click on its clear control. The panel that owns the tree listens, and the
 * matching, revealing and restoring are in SpyneCmsPanelSearchTraits.
 */
export class CmsDataPanelSearchView extends ViewStream {

    constructor(props={}) {
        props.class = 'cms-data-panel-search';
        props.template = require('./templates/cms-data-panel-search.tmpl.html');
        super(props);
    }

    addActionListeners() {
        return [];
    }

    broadcastEvents() {
        return [
            ['input.cms-search-input', 'keyup'],
            ['input.cms-search-input', 'input'],
            ['.cms-search-clear', 'click']
        ];
    }

    onRendered() {
    }
}
