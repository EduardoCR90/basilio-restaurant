import {test} from 'node:test';
import assert from 'node:assert/strict';
import {categoryAnchor, menuDestination, menuHash} from '../src/lib/menu-navigation';

test('category links keep a readable label and resolve to the immutable ID across language changes', () => {
  const id = 'cat.12-az';
  const original = categoryAnchor({_id:id,name:'Pescados y mariscos'});
  const renamed = categoryAnchor({_id:id,name:'Fresh catch'});
  const categories = [{id,anchor:renamed,legacy:'block-2-categoria-'+id}];
  assert.equal(original,'pescados-y-mariscos--cat.12-az');
  for (const hash of [menuHash(original),menuHash(renamed),'#categoria-'+id,'#block-2-categoria-'+id])
    assert.deepEqual(menuDestination(hash,categories),{view:'category',id});
  assert.equal(menuDestination('#contenido',categories),undefined);
  assert.equal(menuDestination('#%weird',categories),undefined);
  assert.equal(menuDestination('#toda-la-carta',categories)?.view,'all');
  assert.equal(menuDestination('',categories)?.view,'categories');
});

test('same labels remain unique and punctuation is safe for real native links', () => {
  const first = {_id:'x ñ',name:'Selección'};
  const second = {_id:'y',name:'Selección'};
  const entries = [first,second].map((item)=>({id:item._id,anchor:categoryAnchor(item)}));
  assert.notEqual(entries[0].anchor,entries[1].anchor);
  assert.equal(menuHash(entries[0].anchor),'#seleccion--x%20%C3%B1');
  assert.deepEqual(menuDestination(menuHash(entries[0].anchor),entries),{view:'category',id:first._id});
});
