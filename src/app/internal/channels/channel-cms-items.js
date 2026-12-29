import {Subject} from 'rxjs';
import {Channel, ChannelPayloadFilter} from 'spyne';
import {CmsSelectItemBoxTraits} from '../traits/cms-select-item-box.traits';
import {CmsNarrowWindowTraits} from '../traits/cms-narrow-window-traits';

export class ChannelCmsItems extends Channel{

  constructor(name, props={}) {
    name="CHANNEL_CMS_ITEMS";
    props.sendCachedPayload = false;
    props.activeStateChecker = CmsSelectItemBoxTraits.cmsSelectItem$createActiveStateChecker();
    props.activeState = props.activeStateChecker();
    props.activeElement = null;
    props.pointerX = undefined;
    props.pointerY = undefined;
    props.hoveredItem = null;
    props.richTextIsOpen = false;

    super(name, props);
  }

  onRegistered(){

    this.getChannel("CHANNEL_WINDOW")
        .subscribe(this.onWindowEvent.bind(this));

    const inputChangedFilter = new ChannelPayloadFilter({
      action: "CHANNEL_SPYNE_JSON_CMS_DATA_UI_INPUT_CHANGED_EVENT"
    })


    this.getChannel("CHANNEL_SPYNE_JSON_CMS_DATA_UI", inputChangedFilter)
        .subscribe(this.onCmsInputItemChangedEvent.bind(this));

    this.getChannel("CHANNEL_TINYMCE")
        .subscribe(this.onRichTextEvent.bind(this));

    // Pointer moves are read straight from the window, not through
    // CHANNEL_WINDOW: there is one a frame while the pointer moves, each
    // would be a payload for every listener on that channel, and all but a
    // few of them change nothing here.
    window.addEventListener('mousemove', this.onPointerMove.bind(this), {passive: true, capture: true});

  }



  sendItemFocusedEvent(payload, srcElement={}){
    const action = "CHANNEL_CMS_ITEMS_FOCUS_EVENT";
    this.sendChannelPayload(action, payload, srcElement);

  }
  sendItemBlurEvent(){
    const action = "CHANNEL_CMS_ITEMS_BLUR_EVENT";
    this.sendChannelPayload(action, {action});
  }

  onRichTextEvent(e){
    const {action} = e;

    if (action === "CHANNEL_TINYMCE_EDIT_RICH_TEXT_EVENT"){
      this.props.richTextIsOpen = true;
    } else if (action === "CHANNEL_TINYMCE_CLOSE_TINYMCE_EVENT"){
      this.props.richTextIsOpen = false;
    }
  }

  onCmsInputItemChangedEvent(e){
    const {cmsKey, cmsId, isKey, textVal} = e.payload;
    if (this.props.activeState.activeElement === undefined){
      return;
    }

    const {activeElement} = this.props.activeState;

    this.props.activeState = this.props.activeStateChecker({cmsId, cmsKey, activeElement})
    const rootId   = this.getRootId(cmsId);



    const spyneCmsItem = activeElement.closest('spyne-cms-item');
    const spyneCmsItemText = spyneCmsItem.querySelector('spyne-cms-item-text');


    const {isActiveBool, activeElementUpdatedBool} = this.props.activeState;
    const rectBox = spyneCmsItemText.getBoundingClientRect();

    const textUpdated = true;

    const newPayload = {rootId, cmsId, cmsKey, rectBox, isActiveBool,textUpdated, textVal, activeElementUpdatedBool};


    if (String(isKey)!=="true") {
      this.sendItemFocusedEvent(newPayload, activeElement);
    }

  }

  onCheckForBlurEvent(){
    // the page has moved under the pointer: whichever item it comes to rest
    // on is new to it, and becomes active at the pointer's next move
    this.props.hoveredItem = null;

    if (this.props.activeState.activeElement !==null){

      this.sendItemBlurEvent();
      this.props.activeState = this.props.activeStateChecker();

    }


  }

  onWindowEvent(e){
    const {action} = e;

    const blurActionsArr = [
        "CHANNEL_WINDOW_SCROLL_EVENT",
        "CHANNEL_WINDOW_RESIZE_EVENT"
    ]

    if (blurActionsArr.includes(action)){
      this.onCheckForBlurEvent();
    }
  }


  getRootId(str){
    return str.replace(/^(cms-\d{8}-)(.*)$/g, "$1")

  }

  /**
   * The pointer has moved: the item it is over becomes the active one.
   *
   * Only a move counts. When the page scrolls, or an item's text gets shorter
   * as it is typed in, another item slides under a pointer that is not
   * moving, and a browser may report that with a mouse event at the position
   * it reported last. That leaves the active item as it is.
   */
  onPointerMove(e){
    const {clientX, clientY, target} = e;
    const {pointerX, pointerY, richTextIsOpen} = this.props;

    if (clientX === pointerX && clientY === pointerY){
      return;
    }

    this.props.pointerX = clientX;
    this.props.pointerY = clientY;

    // in a window too narrow for the CMS, nothing on the page is an item to
    // edit; the resize that got the window there has already cleared any
    // active item
    if (CmsNarrowWindowTraits.cmsNarrow$IsHidden() === true){
      return;
    }

    // the rich text editor stays on the item it is editing, and the keys
    // typed go on to the editor: a hover moves the panel's focus
    if (richTextIsOpen === true){
      return;
    }

    this.onCmsItemHover(target);
  }

  onCmsItemHover(target){
    const spyneCmsItem = CmsSelectItemBoxTraits.cmsSelectItem$GetHoveredItem(target);

    // still over the same item, or still over none: nothing more is sent, so
    // an item's panel row is not centered and focused again at every step.
    // Coming back to an item sends it again, whatever the panel has
    // highlighted in between.
    if (spyneCmsItem === this.props.hoveredItem){
      return;
    }

    this.props.hoveredItem = spyneCmsItem;

    if (spyneCmsItem === null){
      return;
    }

    const {cmsId, cmsKey} = spyneCmsItem.dataset;
    const activeElement = spyneCmsItem.querySelector('rect.cms-item-rect') ?? spyneCmsItem;
    const rootId = this.getRootId(cmsId);
    const rectBox = spyneCmsItem.querySelector('spyne-cms-item-text').getBoundingClientRect();

    this.props.activeState = this.props.activeStateChecker({cmsId, cmsKey, activeElement});
    const {isActiveBool, activeElementUpdatedBool} = this.props.activeState;

    const newPayload = {rootId, cmsId, cmsKey, rectBox, isActiveBool, activeElementUpdatedBool};

    this.sendItemFocusedEvent(newPayload, activeElement);
  }

  addRegisteredActions() {

    return [
      "CHANNEL_CMS_ITEMS_FOCUS_EVENT",
      "CHANNEL_CMS_ITEMS_BLUR_EVENT"
    ];
  }

  onViewStreamInfo(obj) {
    let data = obj.props();
  }

}

