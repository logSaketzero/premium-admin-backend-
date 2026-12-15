const assert = require('node:assert/strict');
const { changeEmailBody } = require('../validators/registerUserValidators');

const ok = changeEmailBody.validate({ user_id: '5', email: '  Foo@Example.COM ' });
assert.equal(ok.error, undefined);
assert.equal(ok.value.email, 'foo@example.com');
assert.equal(ok.value.user_id, 5);
assert.ok(changeEmailBody.validate({ user_id: 5, email: 'not-an-email' }).error);
assert.ok(changeEmailBody.validate({ user_id: 5, email: `${'a'.repeat(250)}@x.com` }).error);
assert.ok(changeEmailBody.validate({ email: 'a@b.com' }).error);
console.log('changeUserEmail validator: ok');
