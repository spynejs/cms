import {SpyneTrait} from 'spyne';

/**
 * SEARCH over property names and values, for CmsDataPanel.
 *
 * What is searched is an index of the model's own data (rootData.rawData),
 * built once: the tree in the DOM is lazy, and most of it is not there to be
 * searched. Rows that are built are read from their fields at search time, so
 * an edited name or value is found as it now reads.
 *
 * Searching writes nothing that is saved. It builds rows the way a hover
 * does, adds and removes two classes, and sets the expand attributes; the
 * serializer reads none of those. What it changes about the tree's look it
 * records first, and clearing the field puts all of it back.
 */

const PATH_SEPARATOR = '\u0000';
// matches revealed at once; the rest are revealed as the user steps to them
const REVEAL_CAP = 150;
const MATCH_CLASS = 'cms-search-match';
const CURRENT_CLASS = 'cms-search-current';
const BUILT_SECTIONS = 'dd[data-is-container="true"]:not([data-materialized="false"])';

export class SpyneCmsPanelSearchTraits extends SpyneTrait {

  constructor(context) {
    let traitPrefix = 'spyneCmsPanelSearch$';
    super(context, traitPrefix);
  }

  /** One entry per property: where its row is, and its name and value in lower case. */
  static spyneCmsPanelSearch$BuildIndex(rawData, idMap, rootCmsId){
    const idByPath = new Map();
    idMap.forEach((pathArr, cmsId)=>idByPath.set(pathArr.join(PATH_SEPARATOR), cmsId));
    const entries = [];

    const walk = (containerVal, pathArr, parentId)=>{
      for (const key of Object.keys(containerVal)){
        if (String(key).startsWith('__cms__')){
          continue;
        }
        const val = containerVal[key];
        const childPath = pathArr.concat(key);
        const isContainer = val !== null && typeof val === 'object';
        const ownId = isContainer === true ? idByPath.get(childPath.join(PATH_SEPARATOR)) : undefined;
        entries.push({
          parentId,
          key: String(key),
          ownId,
          isContainer,
          name: String(key).toLowerCase(),
          value: isContainer === true ? null : String(val).toLowerCase()
        });
        if (isContainer === true && ownId !== undefined){
          walk(val, childPath, ownId);
        }
      }
    };

    if (rawData !== null && typeof rawData === 'object'){
      walk(rawData, [], rootCmsId);
    }
    return entries;
  }

  static spyneCmsPanelSearch$RowKey(cmsId, cmsKey){
    return `${cmsId}${PATH_SEPARATOR}${cmsKey}`;
  }

  /** The names and values of the rows that are built, as their fields read now. */
  static spyneCmsPanelSearch$ReadBuiltRows(panelEl){
    const rowKey = SpyneCmsPanelSearchTraits.spyneCmsPanelSearch$RowKey;
    const built = new Map();
    const readRow = (dd)=>{
      const isContainer = dd.dataset.isContainer === 'true';
      const nameEl = isContainer === true ? dd.querySelector(':scope > dl > dt input') : dd.querySelector(':scope > label input.type-key');
      const valueEl = isContainer === true ? null : dd.querySelector('.cms-panel-input.type-property');
      built.set(rowKey(dd.dataset.cmsId, dd.dataset.cmsKey), {
        name: nameEl !== null ? String(nameEl.value).toLowerCase() : undefined,
        value: valueEl !== null ? String(valueEl.value).toLowerCase() : null
      });
    };
    panelEl.querySelectorAll('dd.cms-panel-property').forEach(readRow);
    return built;
  }

  /** Entries whose name or value contains the query, ignoring case. */
  static spyneCmsPanelSearch$FindMatches(entries, query, builtRows = new Map()){
    const q = String(query).trim().toLowerCase();
    if (q === ''){
      return [];
    }
    const rowKey = SpyneCmsPanelSearchTraits.spyneCmsPanelSearch$RowKey;
    const isMatch = (entry)=>{
      const key = entry.isContainer === true ? rowKey(entry.ownId, 'false') : rowKey(entry.parentId, entry.key);
      const built = builtRows.get(key);
      const name = built !== undefined && built.name !== undefined ? built.name : entry.name;
      const value = built !== undefined ? built.value : entry.value;
      return name.includes(q) || (value !== null && value.includes(q));
    };
    return entries.filter(isMatch);
  }

  static spyneCmsPanelSearch$GetIndex(){
    if (this.props.searchIndex === undefined){
      const {rawData, idMap} = this.props.rootData;
      const rootCmsId = this.props.data.cmsVal.__cms__dataId;
      this.props.searchIndex = SpyneCmsPanelSearchTraits.spyneCmsPanelSearch$BuildIndex(rawData, idMap, rootCmsId);
    }
    return this.props.searchIndex;
  }

  /**
   * The scroll position of the panel and of everything it sits in. Bringing a
   * match into view can move any of them, including one that hides its
   * overflow, so all are recorded.
   */
  static spyneCmsPanelSearch$ReadScrollPositions(){
    const positions = [];
    let el = this.props.el;
    while (el !== null){
      positions.push([el, el.scrollTop, el.scrollLeft]);
      el = el.parentElement;
    }
    return positions;
  }

  /**
   * Centers a row in the element that scrolls the tree, and moves nothing
   * else. scrollIntoView would also shift the panel's outer boxes, which hide
   * their overflow, and the field being typed in would slide away from under
   * the pointer.
   */
  static spyneCmsPanelSearch$CenterRow(row){
    let scroller = row.parentElement;
    const scrolls = (el)=>['auto', 'scroll'].includes(window.getComputedStyle(el).overflowY);
    while (scroller !== null && scrolls(scroller) === false){
      scroller = scroller.parentElement;
    }
    if (scroller === null){
      return;
    }
    const rowBox = row.getBoundingClientRect();
    const scrollerBox = scroller.getBoundingClientRect();
    const rowHeight = Math.min(rowBox.height, scrollerBox.height);
    scroller.scrollTop += (rowBox.top - scrollerBox.top) - (scrollerBox.height - rowHeight) / 2;
  }

  /** Taken once, when a search begins: everything the search may change about the tree's look. */
  static spyneCmsPanelSearch$RecordTreeState(){
    const rootDl = this.props.el.querySelector(':scope > dl');
    const overrides = new Map();
    this.props.el.querySelectorAll('dl').forEach((dl)=>overrides.set(dl, dl.dataset.nestExpandOverride));
    return {
      nestLevel: rootDl.dataset.nestExpandLevel,
      overrides,
      builtSections: new Set(this.props.el.querySelectorAll(BUILT_SECTIONS)),
      scrollPositions: this.spyneCmsPanelSearch$ReadScrollPositions()
    };
  }

  /** Puts back what RecordTreeState recorded. */
  static spyneCmsPanelSearch$RestoreTreeState(state){
    const rootDl = this.props.el.querySelector(':scope > dl');
    const setOrRemove = (el, key, val)=>{
      if (val === undefined){
        delete el.dataset[key];
      } else {
        el.dataset[key] = val;
      }
    };

    // A section built during the search goes back to being an unbuilt shell.
    // One that holds a live row (the pointer or the keyboard has been in it)
    // is kept with its rows, because a live row cannot simply be dropped, and
    // is closed instead, which looks the same. Deepest sections first.
    const unbuildOrClose = (dd)=>{
      if (dd.isConnected !== true){
        return;
      }
      if (dd.querySelector('dd[data-hydrated="true"]') === null && dd.dataset.materialized === 'true'){
        dd.querySelector(':scope > dl > .spyne-cms-property-container').replaceChildren();
        dd.dataset.materialized = 'false';
        delete dd.querySelector(':scope > dl').dataset.nestExpandOverride;
      } else {
        dd.querySelector(':scope > dl').dataset.nestExpandOverride = 'false';
      }
    };
    const builtDuringSearch = Array.from(this.props.el.querySelectorAll(BUILT_SECTIONS)).filter((dd)=>state.builtSections.has(dd) === false);

    state.overrides.forEach((val, dl)=>setOrRemove(dl, 'nestExpandOverride', val));
    builtDuringSearch.reverse().forEach(unbuildOrClose);
    setOrRemove(rootDl, 'nestExpandLevel', state.nestLevel);
    const scrollBack = ([el, top, left])=>{
      el.scrollTop = top;
      el.scrollLeft = left;
    };
    state.scrollPositions.forEach(scrollBack);
  }

  /** The row of a match, building the sections above it if they are not built. Null if it is gone. */
  static spyneCmsPanelSearch$ResolveRow(entry){
    // builds every section from the top down to the match's parent, and the
    // parent's own rows; top-level rows need none of it (the root has no entry)
    this.materializePathToCmsId(entry.parentId);
    const sel = entry.isContainer === true
        ? `dd[data-cms-id="${entry.ownId}"][data-cms-key="false"]`
        : `dd[data-cms-id="${entry.parentId}"][data-cms-key="${window.CSS.escape(entry.key)}"]`;
    const row = this.props.el.querySelector(sel);
    return row === this.props.el ? null : row;
  }

  static spyneCmsPanelSearch$AncestorDls(row){
    const dls = [];
    let dl = row.parentElement.closest('dl');
    while (dl !== null && this.props.el.contains(dl)){
      dls.unshift(dl);
      dl = dl.parentElement.closest('dl');
    }
    return dls;
  }

  /** Highlights a match and reopens any section above it that the developer had closed. */
  static spyneCmsPanelSearch$RevealRow(row){
    row.classList.add(MATCH_CLASS);
    const reopen = (dl)=>{
      if (dl.dataset.nestExpandOverride === 'false'){
        dl.dataset.nestExpandOverride = '';
      }
    };
    this.spyneCmsPanelSearch$AncestorDls(row).forEach(reopen);
  }

  /** Makes sure the current match can be seen, whatever the level buttons are set to. */
  static spyneCmsPanelSearch$OpenPathTo(row){
    const isClosed = (dl)=>window.getComputedStyle(dl).overflow === 'hidden';
    const open = (dl, depth)=>{
      if (isClosed(dl) === false){
        return;
      }
      dl.dataset.nestExpandOverride = 'true';
      if (isClosed(dl) === true){
        this.spyneCmsPanel$SetNestedLevel(depth);
      }
    };
    this.spyneCmsPanelSearch$AncestorDls(row).forEach(open);
  }

  static spyneCmsPanelSearch$ShowCount(){
    const {matches, index} = this.props.search;
    const countEl = this.props.el.querySelector('.cms-search-count');
    const noun = matches.length === 1 ? 'match' : 'matches';
    countEl.textContent = matches.length === 0 ? '0 matches' : `${index + 1} of ${matches.length} ${noun}`;
    countEl.dataset.matchCount = String(matches.length);
  }

  /** Moves to the match at this position, wrapping at either end. */
  static spyneCmsPanelSearch$GoTo(position){
    const {search} = this.props;
    const total = search.matches.length;
    this.props.el.querySelectorAll(`.${CURRENT_CLASS}`).forEach((el)=>el.classList.remove(CURRENT_CLASS));
    if (total === 0){
      this.spyneCmsPanelSearch$ShowCount();
      return;
    }
    // a match whose row has since been deleted is passed over
    for (let tries = 0; tries < total; tries++){
      const index = (((position + tries) % total) + total) % total;
      const row = this.spyneCmsPanelSearch$ResolveRow(search.matches[index]);
      if (row !== null){
        search.index = index;
        this.spyneCmsPanelSearch$RevealRow(row);
        this.spyneCmsPanelSearch$OpenPathTo(row);
        row.classList.add(CURRENT_CLASS);
        this.spyneCmsPanelSearch$CenterRow(row);
        break;
      }
    }
    this.spyneCmsPanelSearch$ShowCount();
  }

  static spyneCmsPanelSearch$Run(query){
    if (this.props.search === undefined){
      this.props.search = {treeState: this.spyneCmsPanelSearch$RecordTreeState(), matches: [], index: 0, query: ''};
    }
    const {search} = this.props;
    search.query = query;
    this.props.el.querySelectorAll(`.${MATCH_CLASS}`).forEach((el)=>el.classList.remove(MATCH_CLASS, CURRENT_CLASS));

    const builtRows = SpyneCmsPanelSearchTraits.spyneCmsPanelSearch$ReadBuiltRows(this.props.el);
    search.matches = SpyneCmsPanelSearchTraits.spyneCmsPanelSearch$FindMatches(this.spyneCmsPanelSearch$GetIndex(), query, builtRows);
    search.index = 0;

    const reveal = (entry)=>{
      const row = this.spyneCmsPanelSearch$ResolveRow(entry);
      if (row !== null){
        this.spyneCmsPanelSearch$RevealRow(row);
      }
    };
    search.matches.slice(0, REVEAL_CAP).forEach(reveal);
    this.spyneCmsPanelSearch$GoTo(0);
  }

  /** The clear control is active only while the field holds text. */
  static spyneCmsPanelSearch$ShowClearState(){
    const inputEl = this.props.el.querySelector('.cms-search-input');
    const clearEl = this.props.el.querySelector('.cms-search-clear');
    clearEl.disabled = inputEl.value === '';
  }

  /** Ends the search and puts the tree back as it was when the search began. */
  static spyneCmsPanelSearch$Clear(){
    const inputEl = this.props.el.querySelector('.cms-search-input');
    const countEl = this.props.el.querySelector('.cms-search-count');
    inputEl.value = '';
    this.spyneCmsPanelSearch$ShowClearState();
    countEl.textContent = '';
    delete countEl.dataset.matchCount;
    if (this.props.search === undefined){
      return;
    }
    this.props.el.querySelectorAll(`.${MATCH_CLASS}, .${CURRENT_CLASS}`).forEach((el)=>el.classList.remove(MATCH_CLASS, CURRENT_CLASS));
    this.spyneCmsPanelSearch$RestoreTreeState(this.props.search.treeState);
    this.props.search = undefined;
  }

  /** Searches for what the field holds now, unless that is what was last searched for. */
  static spyneCmsPanelSearch$SearchFieldText(){
    const query = String(this.props.el.querySelector('.cms-search-input').value);
    if (query.trim() === ''){
      this.spyneCmsPanelSearch$Clear();
      return true;
    }
    this.spyneCmsPanelSearch$ShowClearState();
    const isNewQuery = this.props.search === undefined || this.props.search.query !== query;
    if (isNewQuery === true){
      this.spyneCmsPanelSearch$Run(query);
    }
    return isNewQuery;
  }

  /** Any change to the field's text: typing, a paste from the menu, a drop. */
  static spyneCmsPanelSearch$OnInput(e){
    this.spyneCmsPanelSearch$SearchFieldText();
  }

  /** The keys that end the search or move between matches. */
  static spyneCmsPanelSearch$OnKeyup(e){
    const key = e.event !== undefined ? e.event.key : undefined;
    const shiftKey = e.event !== undefined && e.event.shiftKey === true;
    if (key === 'Escape'){
      this.spyneCmsPanelSearch$Clear();
      return;
    }
    // the payload carries no value; the field is inside this panel's element
    if (this.spyneCmsPanelSearch$SearchFieldText() === true || this.props.search === undefined){
      return;
    }
    const step = {Enter: shiftKey === true ? -1 : 1, ArrowDown: 1, ArrowUp: -1}[key];
    if (step !== undefined){
      this.spyneCmsPanelSearch$GoTo(this.props.search.index + step);
    }
  }

  static spyneCmsPanelSearch$OnClearClick(e){
    this.spyneCmsPanelSearch$Clear();
    // the control is inactive now and cannot hold the keyboard: the field takes it
    this.props.el.querySelector('.cms-search-input').focus();
  }
}
