import {test} from 'node:test';
import assert from 'node:assert/strict';
import {feedbackDraft,contactEmail,commentLimit} from '../site/lib/feedback.js';

test('the email works with only a star rating and a short build number',()=>{
  for(let rating=1;rating<=5;rating++){
    const {body,href}=feedbackDraft(rating,'   ','explore','fe14b1175d82e9c');
    const mail=new URL(href);
    assert.equal(mail.protocol,'mailto:');
    assert.equal(mail.pathname,contactEmail);
    assert.equal(mail.searchParams.get('subject'),'Northwoods · '+rating+'/5 stars · Explore');
    assert.equal(mail.searchParams.get('body'),body);
    assert.equal(body,'Northwoods feedback\r\n'+rating+'/5 stars · Explore · Build fe14b11');
    assert.ok(!href.includes('+'));
  }
  for(const invalid of [0,-1,6,2.5,undefined,NaN,'5']){
    assert.throws(()=>feedbackDraft(invalid,'','run','local'),RangeError);
  }
});

test('feedback keeps punctuation, Unicode and newlines confined to the email body',()=>{
  const note='Great! 🐺 + snow = fun?\n&cc=other@example.com # 45% <text>\rBcc: nobody';
  const {href,body}=feedbackDraft(3,note,'lights','local');
  const mail=new URL(href);
  assert.deepEqual([...mail.searchParams.keys()],['subject','body']);
  assert.equal(mail.hash,'');
  assert.equal(mail.searchParams.get('body'),body);
  assert.ok(body.endsWith(note.replace(/[\r\n]/g,'\r\n')));
  assert.match(body,/Winter Lights · Build local/);
  assert.equal(mail.searchParams.get('subject'),'Northwoods · 3/5 stars · Winter Lights');
});

test('a long report is bounded, including a truncated emoji at the cutoff',()=>{
  const note='a'.repeat(commentLimit-1)+'🌲'.repeat(10);
  const {href}=feedbackDraft(5,note,'run','local');
  assert.equal(new URL(href).searchParams.get('body').split('\r\n\r\n')[1].length,commentLimit);
});
