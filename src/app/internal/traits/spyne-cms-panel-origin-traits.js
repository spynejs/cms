import {SpyneTrait} from 'spyne';
import {SpyneCmsPanelDataTraits} from './spyne-cms-panel-data-traits';

/**
 * WHERE A ROW CAME FROM.
 *
 * A save writes an untouched value as the model file has it (see
 * SpyneCmsProxyTraits.spyneCms$RestorePristineValues). For that, each value
 * has to be traced to the place in the file it was loaded from. Position
 * cannot do it: once a list item is deleted, moved or pasted, the row at
 * position 0 is no longer the file's item 0. Row ids cannot do it either:
 * new and pasted rows share their parent's id and take fresh keys.
 *
 * So the row element itself is the identity. A row built from the loaded
 * model is recorded here with the path it was loaded from. A row keeps that
 * record when it is renamed or moved, because it is the same element. A row
 * that is created, duplicated or pasted has no record, and neither has
 * anything built inside it, so its values are never given another's text.
 */

// row element -> the path in the loaded model, as an array of keys
const _origins = new WeakMap();
const CHILD_ROWS = ':scope > dl > .spyne-cms-property-container > dd';

export class SpyneCmsPanelOriginTraits extends SpyneTrait {

  constructor(context) {
    let traitPrefix = 'spyneCmsPanelOrigin$';
    super(context, traitPrefix);
  }

  /** The panel's own element holds the top-level rows; it is the root, path []. */
  static spyneCmsPanelOrigin$StampRoot(panelEl){
    _origins.set(panelEl, []);
    SpyneCmsPanelOriginTraits.spyneCmsPanelOrigin$StampChildren(panelEl);
  }

  /**
   * Call directly after a container's rows are built from the loaded model,
   * while each row's key still reads as loaded. Does nothing for a container
   * that has no record itself (one that was created or pasted).
   */
  static spyneCmsPanelOrigin$StampChildren(containerEl){
    const parentPath = _origins.get(containerEl);
    if (parentPath === undefined){
      return;
    }
    const stamp = (dd)=>{
      const key = SpyneCmsPanelDataTraits.spyneCmsPanelData$GetKeyFromDom(dd, dd.dataset.cmsType);
      _origins.set(dd, parentPath.concat(String(key)));
    };
    containerEl.querySelectorAll(CHILD_ROWS).forEach(stamp);
  }

  /**
   * A tree shaped like the data the serializer returns for the same element
   * (spyneCmsPanelData$GetDataFromDom), holding for each value the path it
   * was loaded from, or null. built: false marks a section that was never
   * built, whose value the serializer takes whole from the loaded model.
   */
  static spyneCmsPanelOrigin$GetOriginTree(el){
    const {cmsType, overrideVal} = el.dataset;
    const origin = _origins.get(el) ?? null;
    if (cmsType === 'primitive'){
      return {origin};
    }
    if (overrideVal){
      return {origin: null, built: true};
    }
    if (el.dataset.materialized === 'false'){
      return {origin, built: false};
    }
    const children = cmsType === 'array' ? [] : {};
    const addChild = (dd)=>{
      const key = SpyneCmsPanelDataTraits.spyneCmsPanelData$GetKeyFromDom(dd, dd.dataset.cmsType);
      children[key] = SpyneCmsPanelOriginTraits.spyneCmsPanelOrigin$GetOriginTree(dd);
    };
    el.querySelectorAll(CHILD_ROWS).forEach(addChild);
    return {origin, built: true, children};
  }
}
