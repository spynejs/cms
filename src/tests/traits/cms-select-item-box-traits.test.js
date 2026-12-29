const {expect, assert} = require('chai');
const {CmsSelectItemBoxTraits} = require('../../app/internal/traits/cms-select-item-box.traits');
const {CmsDataPanelEl} = require('../mocks/cms-data-to-dom-items');
const {ViewStreamSelector, ViewStream} = require('../../../../spyne');

describe('should test cms select item box traits', () => {
  let dataPanelEl;// =  document.querySelector('#mock-cms-data-panel');;

  let dataPanelel$;// = ViewStreamSelector(dataPanelEl);
  let dataPanelItem;// = {el$: dataPanelel$};
  let dataPanelView;


  before(function(){

    const body = document.querySelector('body');
    const div = document.createElement('div');
    div.setAttribute('id', 'mock-cms-data-panel');
    div.innerHTML=CmsDataPanelEl;
    body.appendChild(div);
    const divMock = document.querySelector('#mock-cms-data-panel');
    dataPanelEl =  document.querySelector('#mock-cms-data-panel');;

    dataPanelel$ = ViewStreamSelector(dataPanelEl);
    const el$ = dataPanelel$;
    const props = {el$};
    dataPanelItem = {el$, props};



    const panelEl = document.querySelector(".cms-data-panel.cms-56320000-");
    dataPanelView = new ViewStream({el:panelEl});

  })

  after(function(){
    const divMock = document.querySelector('#mock-cms-data-panel');

    document.body.removeChild(divMock);
  })



  it('should show that select item box traits exists ', () => {

    expect(CmsSelectItemBoxTraits).to.exist;

  });

  it('should test active element state checker ', ()=>{

    const stateChecker = CmsSelectItemBoxTraits.cmsSelectItem$createActiveStateChecker();

    const isActiveFalseNoIds = stateChecker({activeElement:dataPanelEl});

    const isNowActive = stateChecker({cmsId: 1, cmsKey:'test', activeElement:dataPanelEl})
    const isNotUpdated = stateChecker({cmsId: 1, cmsKey:'test', activeElement:dataPanelEl});
    const isBlur = stateChecker();

    expect(isActiveFalseNoIds.isActiveBool).to.be.false;
    expect(isActiveFalseNoIds.activeElementUpdatedBool).to.be.true;
    expect(isNowActive.isActiveBool).to.be.true;
    expect(isNowActive.activeElementUpdatedBool).to.be.true;
    expect(isNotUpdated.isActiveBool).to.be.true;
    expect(isNotUpdated.activeElementUpdatedBool).to.be.false;
    expect(isBlur.isActiveBool).to.be.false;
    expect(isBlur.activeElementUpdatedBool).to.be.true;
    //console.log("state checker null add ",isBlur)

  })


});


describe('should find the cms item the pointer is over', () => {
  const svgns = 'http://www.w3.org/2000/svg';
  const getHoveredItem = CmsSelectItemBoxTraits.cmsSelectItem$GetHoveredItem;
  let holder, outside;

  // an item as the app renders it: its text, and a ring and corner drawn over it
  const makeItem = (cmsId, cmsKey, opts = {}) => {
    const item = document.createElement('spyne-cms-item');

    if (cmsId !== undefined){
      item.dataset.cmsId = cmsId;
    }
    if (cmsKey !== undefined){
      item.dataset.cmsKey = cmsKey;
    }

    if (opts.withText !== false){
      const text = document.createElement('spyne-cms-item-text');
      text.innerHTML = 'Some <b>bold</b> text';
      item.appendChild(text);
    }

    const svg = document.createElementNS(svgns, 'svg');
    const corner = document.createElementNS(svgns, 'rect');
    corner.setAttribute('class', 'box');
    const ring = document.createElementNS(svgns, 'rect');
    ring.setAttribute('class', 'cms-item-rect stroked');
    svg.appendChild(corner);
    svg.appendChild(ring);
    item.appendChild(svg);

    return item;
  };

  const textOf = (item)=>item.querySelector(':scope > spyne-cms-item-text');
  const ringOf = (item)=>item.querySelector(':scope > svg > rect.cms-item-rect');
  const cornerOf = (item)=>item.querySelector(':scope > svg > rect.box');

  before(function(){
    holder = document.createElement('div');
    holder.setAttribute('id', 'mock-hovered-items');
    outside = document.createElement('p');
    outside.textContent = 'not an item';
    holder.appendChild(outside);
    document.body.appendChild(holder);
  });

  after(function(){
    document.body.removeChild(holder);
  });

  it('should return the item when the pointer is over its text, ring or corner', () => {
    const item = holder.appendChild(makeItem('cms-12345678-0000000001', 'headline'));

    expect(getHoveredItem(textOf(item))).to.equal(item);
    expect(getHoveredItem(textOf(item).querySelector('b'))).to.equal(item);
    expect(getHoveredItem(ringOf(item))).to.equal(item);
    expect(getHoveredItem(cornerOf(item))).to.equal(item);
    expect(getHoveredItem(item)).to.equal(item);
  });

  it('should return null when the pointer is over no item', () => {
    holder.appendChild(makeItem('cms-12345678-0000000002', 'text'));

    expect(getHoveredItem(outside)).to.be.null;
    expect(getHoveredItem(holder)).to.be.null;
    expect(getHoveredItem(document.body)).to.be.null;
  });

  it('should pass over an item whose id is not a cms id', () => {
    const odd = holder.appendChild(makeItem('Ut case tincidunt signiferumque mei.', 'myTestVal'));

    expect(getHoveredItem(textOf(odd))).to.be.null;
    expect(getHoveredItem(ringOf(odd))).to.be.null;
  });

  it('should pass over an item with no id, no key or no text element', () => {
    const noId = holder.appendChild(makeItem(undefined, 'title'));
    const noKey = holder.appendChild(makeItem('cms-12345678-0000000003', undefined));
    const noText = holder.appendChild(makeItem('cms-12345678-0000000004', 'title', {withText: false}));

    expect(getHoveredItem(textOf(noId))).to.be.null;
    expect(getHoveredItem(textOf(noKey))).to.be.null;
    expect(getHoveredItem(ringOf(noText))).to.be.null;
  });

  it('should return the innermost item, or the nearest one around an item that does not count', () => {
    const outer = holder.appendChild(makeItem('cms-12345678-0000000005', 'body'));
    const inner = textOf(outer).appendChild(makeItem('cms-12345678-0000000006', 'link'));
    const odd = textOf(outer).appendChild(makeItem('plain text as an id', 'x'));

    expect(getHoveredItem(textOf(inner))).to.equal(inner);
    expect(getHoveredItem(ringOf(inner))).to.equal(inner);
    expect(getHoveredItem(textOf(odd))).to.equal(outer);
    expect(getHoveredItem(ringOf(odd))).to.equal(outer);
  });

  it('should return null for a target that is not an element', () => {
    expect(getHoveredItem(undefined)).to.be.null;
    expect(getHoveredItem(null)).to.be.null;
    expect(getHoveredItem(document)).to.be.null;
    expect(getHoveredItem(window)).to.be.null;
  });
});
