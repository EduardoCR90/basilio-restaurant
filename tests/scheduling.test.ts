import {describe,it} from 'node:test';
import assert from 'node:assert/strict';
import { closureMessage, nextRestaurantDay, openingDayLabel, restaurantDate } from '../src/lib/scheduling';
import { getMenu } from '../src/lib/pages';
import { localizedDocument } from '../src/types/localization';
import type { Content } from '../src/types/content';

describe('restaurant scheduling', () => {
  it('changes dates at the restaurant midnight on both clock-change days', () => {
    const at = restaurantDate('Atlantic/Canary');
    for (const [now, midnight] of [
      ['2026-03-29T00:00:00Z','2026-03-29T23:00:00Z'],
      ['2026-10-24T23:00:00Z','2026-10-26T00:00:00Z'],
    ]) {
      const expected = Date.parse(midnight);
      const next = nextRestaurantDay(Date.parse(now), at);
      assert.ok(next >= expected && next - expected <= 250);
      assert.notEqual(at(expected - 1), at(next));
    }
  });

  it('orders hidden and newly published categories safely without replacing legacy order', () => {
    const categories = [
      {_id:'one',name:'One',visible:true,order:1},
      {_id:'two',name:'Two',visible:true,order:2},
      {_id:'hidden',name:'Hidden',visible:false,order:3},
      {_id:'new',name:'New',visible:true,order:0},
    ];
    const content = {categories, dishes:[], settings:{categoryOrder:['hidden','two','one','stale']}} as unknown as Content;
    assert.deepEqual(getMenu(content).categories.map(({_id})=>_id),['two','one','new']);
    assert.deepEqual(getMenu(content,['new','two']).categories.map(({_id})=>_id),['two','new']);
    content.settings.categoryOrder = undefined;
    assert.deepEqual(getMenu(content).categories.map(({_id})=>_id),['new','one','two']);
  });

  it('keeps structured days out of machine translation and uses localized closure fallback', async () => {
    const source = {hours:[{days:'Lunes',time:'09:00–15:00',weekdays:[1]}],closures:{message:'Cierre especial'}};
    const result = await localizedDocument(source, 'settings', 'en');
    assert.equal(result.complete,true);
    assert.equal(result.document.hours[0].days,'Lunes');
    assert.equal(openingDayLabel(source.hours[0],'en'),'Monday');
    assert.equal(closureMessage('en',result.document.closures.message),'Our restaurant is closed today');
    assert.equal(closureMessage('es',source.closures.message),'Cierre especial');
  });
});
