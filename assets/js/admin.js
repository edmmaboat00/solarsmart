/* Product admin: sign in with Firebase Auth, then add, edit, hide or delete products in Firestore.
   Photos are resized in the browser (900 px and 480 px) and stored in Firebase Storage.
   Only accounts listed in the Firestore `admins` collection can change anything; the rules in
   firestore.rules and storage.rules enforce that, this page only explains it. */
const SDK = 'https://www.gstatic.com/firebasejs/12.4.0/firebase-';
const SS = window.SS;
const FB = SS.firebase;
const $ = (id) => document.getElementById(id);
const PANELS = ['loading', 'setup', 'signin', 'denied', 'manager'];

let A, F, S, auth, db, storage;
let products = [];

function show(id) {
  PANELS.forEach((p) => { $(p).hidden = p !== id; });
}

function friendly(err) {
  const code = (err && err.code) || '';
  if (/invalid-credential|wrong-password|user-not-found|invalid-email/.test(code)) return 'That email and password don’t match an admin account.';
  if (/too-many-requests/.test(code)) return 'Too many attempts. Wait a few minutes or reset your password.';
  if (/network-request-failed|unavailable/.test(code)) return 'Can’t reach Firebase. Check your internet connection and try again.';
  if (/permission-denied|unauthorized/.test(code)) return 'Firebase refused the change. Check that this account is in the admins collection and that the security rules are published.';
  if (/storage\/(quota-exceeded|unknown)|402/.test(code + (err.message || ''))) return 'Photo storage isn’t available. Cloud Storage needs the Blaze plan; see the setup guide.';
  return (err && err.message) || 'Something went wrong. Try again.';
}

/* ---------- start-up ---------- */
async function start() {
  if (!FB.projectId) { show('setup'); return; }
  [A, F, S] = await Promise.all(['auth', 'firestore', 'storage'].map((m) => import(SDK + m + '.js')));
  const { initializeApp } = await import(SDK + 'app.js');
  const app = initializeApp({ apiKey: FB.apiKey, authDomain: FB.authDomain, projectId: FB.projectId, storageBucket: FB.storageBucket, appId: FB.appId });
  auth = A.getAuth(app);
  db = F.getFirestore(app);
  storage = FB.storageBucket ? S.getStorage(app) : null;
  if (FB.emulators) {
    const host = FB.emulators.host || '127.0.0.1';
    A.connectAuthEmulator(auth, 'http://' + host + ':' + FB.emulators.auth, { disableWarnings: true });
    F.connectFirestoreEmulator(db, host, FB.emulators.firestore);
    if (storage) S.connectStorageEmulator(storage, host, FB.emulators.storage);
  }

  A.onAuthStateChanged(auth, async (user) => {
    setSignOut(!!user);
    if (!user) { show('signin'); return; }
    show('loading');
    let isAdmin = false;
    try { isAdmin = (await F.getDoc(F.doc(db, 'admins', user.uid))).exists(); } catch (e) { isAdmin = false; }
    if (!isAdmin) {
      $('denied-email').textContent = user.email || 'this account';
      $('denied-uid').textContent = user.uid;
      show('denied');
      return;
    }
    $('who').textContent = user.email;
    show('manager');
    await loadProducts();
  });
}

function setSignOut(on) {
  let btn = document.getElementById('topbar-signout');
  if (on && !btn) {
    btn = document.createElement('button');
    btn.id = 'topbar-signout';
    btn.type = 'button';
    btn.className = 'btn btn--text';
    btn.textContent = 'Sign out';
    btn.setAttribute('data-signout', '');
    document.querySelector('.topbar__inner').appendChild(btn);
  }
  if (btn) btn.hidden = !on;
}

/* ---------- sign in ---------- */
$('signin-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  const err = $('signin-err');
  err.hidden = true;
  if (!SS.validate(form)) return;
  const btn = $('signin-btn');
  btn.disabled = true;
  btn.textContent = 'Signing in…';
  try {
    await A.signInWithEmailAndPassword(auth, form.elements.email.value.trim(), form.elements.password.value);
    form.reset();
  } catch (ex) {
    err.textContent = friendly(ex);
    err.hidden = false;
  } finally {
    btn.disabled = false;
    btn.textContent = 'Sign in';
  }
});

$('reset-btn').addEventListener('click', async () => {
  const email = $('a-email').value.trim();
  if (!email) {
    $('a-email-err').textContent = 'Enter your email first, then choose Forgot password.';
    $('a-email-err').hidden = false;
    $('a-email').focus();
    return;
  }
  try { await A.sendPasswordResetEmail(auth, email); } catch (ex) { if (!/user-not-found/.test(ex.code || '')) { SS.toast(friendly(ex)); return; } }
  SS.toast('If that address has an account, a reset link is on its way.');
});

document.addEventListener('click', (e) => {
  if (e.target.closest('[data-signout]')) A.signOut(auth);
});

$('copy-uid').addEventListener('click', () => {
  const uid = $('denied-uid').textContent;
  navigator.clipboard.writeText(uid).then(() => SS.toast('User ID copied'), () => {
    const range = document.createRange();
    range.selectNodeContents($('denied-uid'));
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    SS.toast('Press Ctrl+C to copy the selected ID');
  });
});

/* ---------- product list ---------- */
const catSelect = $('admin-cat');
catSelect.innerHTML = '<option value="">All categories</option>' + SS.D.categories.map((c) => '<option>' + SS.esc(c.name) + '</option>').join('');
$('admin-q').addEventListener('input', render);
catSelect.addEventListener('change', render);

async function loadProducts() {
  $('list').innerHTML = '<div class="admin-status"><span class="spinner" aria-hidden="true"></span><p>Loading products…</p></div>';
  try {
    const snap = await F.getDocs(F.collection(db, 'products'));
    products = snap.docs.map((d) => Object.assign({ id: d.id }, d.data()))
      .sort((a, b) => ((a.order ?? 999) - (b.order ?? 999)) || String(a.name).localeCompare(String(b.name)));
    render();
  } catch (ex) {
    $('list').innerHTML = '<p class="err" style="padding:18px">' + SS.esc(friendly(ex)) + '</p>';
  }
}

function thumbHtml(p) {
  return '<span class="arow__img" style="background:' + SS.category(p.category).tint + '">' + SS.productImg(p) + '</span>';
}

function render() {
  const term = $('admin-q').value.trim().toLowerCase();
  const cat = catSelect.value;
  const shown = products.filter((p) => (!cat || p.category === cat) &&
    (!term || (p.name + ' ' + p.category + ' ' + p.spec + ' ' + p.id).toLowerCase().includes(term)));
  const hidden = products.filter((p) => p.active === false).length;
  $('count').textContent = products.length + ' product' + (products.length === 1 ? '' : 's') + (hidden ? ', ' + hidden + ' hidden' : '');
  $('empty').hidden = products.length > 0;
  $('list').hidden = products.length === 0;
  $('list').innerHTML = shown.length ? shown.map((p) => {
    const tags = (p.featured ? '<span class="tag tag--green">Featured</span>' : '') +
      (p.active === false ? '<span class="tag">Hidden</span>' : '') +
      (p.stock <= 0 ? '<span class="tag tag--red">Sold out</span>' : '');
    return '<div class="arow">' + thumbHtml(p) +
      '<div class="arow__main"><strong>' + SS.esc(p.name) + '</strong><span>' + SS.esc(p.category) + ' - ' + SS.esc(p.spec || '') + '</span>' +
      (tags ? '<span class="arow__tags">' + tags + '</span>' : '') + '</div>' +
      '<div class="arow__price"><strong class="num">' + SS.money(p.price) + '</strong><span class="num">' + (p.stock || 0) + ' in stock</span></div>' +
      '<button class="btn btn--outline btn--sm" type="button" data-edit="' + SS.esc(p.id) + '">Edit</button></div>';
  }).join('') : '<p class="muted" style="padding:18px">No products match. Clear the search or pick another category.</p>';
}

$('list').addEventListener('click', (e) => {
  const b = e.target.closest('[data-edit]');
  if (b) openEditor(products.find((p) => p.id === b.dataset.edit));
});
$('add-btn').addEventListener('click', () => openEditor(null));

/* ---------- starter import ---------- */
$('import-btn').addEventListener('click', async () => {
  const btn = $('import-btn');
  btn.disabled = true;
  btn.textContent = 'Importing…';
  try {
    const batch = F.writeBatch(db);
    SS.starterProducts().forEach((p, i) => batch.set(F.doc(db, 'products', p.id), toDoc(p, { order: i + 1, createdAt: F.serverTimestamp() })));
    await batch.commit();
    SS.forgetCatalog();
    SS.toast('18 products imported');
    await loadProducts();
  } catch (ex) {
    SS.toast(friendly(ex));
  } finally {
    btn.disabled = false;
    btn.textContent = 'Import the 18 starter products';
  }
});

/* The Firestore document for a product; field list matches firestore.rules. */
function toDoc(p, extra) {
  return Object.assign({
    name: p.name,
    slug: p.slug || p.id,
    category: p.category,
    price: p.price,
    oldPrice: p.oldPrice || null,
    spec: p.spec || '',
    description: p.description || '',
    warranty: p.warranty || '',
    stock: p.stock || 0,
    rating: p.rating == null ? 4.8 : p.rating,
    featured: !!p.featured,
    active: p.active !== false,
    order: p.order || 0,
    image: p.image || '',
    thumb: p.thumb || '',
    imagePaths: p.imagePaths || [],
    updatedAt: F.serverTimestamp()
  }, extra || {});
}

/* ---------- photos ---------- */
async function resize(file, max) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  let blob = await new Promise((r) => canvas.toBlob(r, 'image/webp', 0.8));
  if (!blob || blob.type !== 'image/webp') blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.85));
  return blob;
}

async function upload(path, blob) {
  const r = S.ref(storage, path);
  await S.uploadBytes(r, blob, { contentType: blob.type, cacheControl: 'public, max-age=31536000' });
  return { path, url: await S.getDownloadURL(r) };
}

function removeFiles(paths) {
  if (!storage) return;
  (paths || []).forEach((p) => S.deleteObject(S.ref(storage, p)).catch(() => { /* already gone */ }));
}

/* ---------- editor ---------- */
const slugify = (s) => s.toLowerCase().replace(/²/g, '').replace(/\./g, '-').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

function openEditor(p) {
  const isNew = !p;
  const v = p || { category: SS.D.categories[0].name, warranty: '2 years', stock: 10, rating: 4.8, active: true, order: products.reduce((m, x) => Math.max(m, x.order || 0), 0) + 1 };
  let pending = null;       // { big, small } blobs for a newly chosen photo
  let removePhoto = false;
  let slugTouched = false;
  let busy = false;

  const d = document.createElement('dialog');
  d.className = 'modal modal--wide modal--left';
  const num = (x) => (x == null ? '' : String(x));
  d.innerHTML = '<h2>' + (isNew ? 'Add product' : 'Edit product') + '</h2>' +
    '<form class="editor" novalidate>' +
    '<div class="field full"><label for="e-name">Product name</label><input class="input" id="e-name" name="name" maxlength="120" required data-msg="Enter the product name." value="' + SS.esc(v.name || '') + '"><span class="err" id="e-name-err" hidden></span></div>' +
    '<div class="field full"><label for="e-slug">Web address</label><div class="prefixed prefixed--wide"><span>product.html?id=</span><input class="input" id="e-slug" name="slug" maxlength="60" required data-msg="Enter a web address, such as 3kw-grid-tie-inverter." value="' + SS.esc(isNew ? '' : (v.slug || v.id)) + '"' + (isNew ? '' : ' readonly') + '></div>' +
      '<span class="hint">' + (isNew ? 'Lowercase letters, numbers and dashes. It can’t be changed later, so shared links keep working.' : 'Fixed so shared links keep working.') + '</span><span class="err" id="e-slug-err" hidden></span></div>' +
    '<div class="field"><label for="e-category">Category</label><select class="input" id="e-category" name="category">' +
      SS.D.categories.map((c) => '<option' + (c.name === v.category ? ' selected' : '') + '>' + SS.esc(c.name) + '</option>').join('') + '</select></div>' +
    '<div class="field"><label for="e-warranty">Warranty</label><input class="input" id="e-warranty" name="warranty" maxlength="40" value="' + SS.esc(v.warranty || '') + '"></div>' +
    '<div class="field"><label for="e-price">Price (GH₵)</label><input class="input" id="e-price" name="price" type="number" inputmode="decimal" min="1" step="any" required data-msg="Enter the price in cedis." value="' + num(v.price) + '"><span class="err" id="e-price-err" hidden></span></div>' +
    '<div class="field"><label for="e-old">Old price (optional)</label><input class="input" id="e-old" name="oldPrice" type="number" inputmode="decimal" min="1" step="any" value="' + num(v.oldPrice) + '"><span class="hint">Shows the old price crossed out with a discount badge.</span><span class="err" id="e-old-err" hidden></span></div>' +
    '<div class="field full"><label for="e-spec">Key specification</label><input class="input" id="e-spec" name="spec" maxlength="160" required data-msg="Enter a one-line specification." placeholder="e.g. 48V - 120A MPPT - Wi-Fi" value="' + SS.esc(v.spec || '') + '"><span class="err" id="e-spec-err" hidden></span></div>' +
    '<div class="field full"><label for="e-desc">Description (optional)</label><textarea class="input" id="e-desc" name="description" maxlength="4000" rows="4" placeholder="What it powers, what’s in the box, installation notes. Leave a blank line between paragraphs.">' + SS.esc(v.description || '') + '</textarea></div>' +
    '<div class="field"><label for="e-stock">Units in stock</label><input class="input" id="e-stock" name="stock" type="number" inputmode="numeric" min="0" step="1" value="' + num(v.stock) + '"><span class="hint">0 shows the product as sold out.</span><span class="err" id="e-stock-err" hidden></span></div>' +
    '<div class="field"><label for="e-rating">Rating (0 to 5)</label><input class="input" id="e-rating" name="rating" type="number" inputmode="decimal" min="0" max="5" step="0.1" value="' + num(v.rating) + '"><span class="err" id="e-rating-err" hidden></span></div>' +
    '<div class="field"><label for="e-order">Position in shop</label><input class="input" id="e-order" name="order" type="number" inputmode="numeric" min="0" step="1" value="' + num(v.order) + '"><span class="hint">Lower numbers show first under Recommended.</span><span class="err" id="e-order-err" hidden></span></div>' +
    '<div class="field editor__checks"><label class="check"><input type="checkbox" name="active"' + (v.active !== false ? ' checked' : '') + '><span>Show in shop<small>Untick to hide it without deleting.</small></span></label>' +
      '<label class="check"><input type="checkbox" name="featured"' + (v.featured ? ' checked' : '') + '><span>Featured<small>Also shown on the home page.</small></span></label></div>' +
    '<div class="field full"><span class="label">Photo</span><div class="photo-pick">' +
      '<div class="photo-pick__preview" id="e-preview" style="background:' + SS.category(v.category).tint + '">' + SS.productImg(v, true) + '</div>' +
      '<div class="photo-pick__actions">' +
        '<label class="btn btn--outline btn--sm" for="e-photo"' + (storage ? '' : ' aria-disabled="true"') + '>' + SS.ic('photo_camera') + 'Choose photo</label>' +
        '<input class="sr-only" type="file" id="e-photo" accept="image/jpeg,image/png,image/webp,image/*"' + (storage ? '' : ' disabled') + '>' +
        '<button class="btn btn--text btn--sm" type="button" id="e-photo-remove"' + (v.image ? '' : ' hidden') + '>Use the category photo instead</button>' +
        '<span class="hint" id="e-photo-hint">' + (storage ? 'JPG, PNG or WebP. It’s resized to 900 px before upload.' : 'Photo uploads need Firebase Storage, which needs the Blaze plan. Until then the product uses its category photo.') + '</span>' +
      '</div></div></div>' +
    '<p class="err full" id="e-err" hidden></p>' +
    '<div class="editor__foot full">' +
      (isNew ? '' : '<button class="btn btn--text editor__delete" type="button" id="e-delete">' + SS.ic('delete') + 'Delete</button>') +
      '<span class="spacer"></span><button class="btn btn--outline" type="button" id="e-cancel">Cancel</button><button class="btn" type="submit" id="e-save">' + (isNew ? 'Add product' : 'Save changes') + '</button>' +
    '</div>' +
    '<div class="editor__confirm full" id="e-confirm" hidden><p><strong>Delete ' + SS.esc(v.name || '') + '?</strong> It disappears from the shop and can’t be restored. Untick Show in shop instead if you may sell it again.</p>' +
      '<div class="row"><span class="spacer"></span><button class="btn btn--outline" type="button" id="e-confirm-no">Keep it</button><button class="btn btn--danger" type="button" id="e-confirm-yes">Delete permanently</button></div></div>' +
    '</form>';
  document.body.appendChild(d);
  const form = d.querySelector('form');
  const el = (id) => d.querySelector('#' + id);

  el('e-name').addEventListener('input', () => {
    if (isNew && !slugTouched) el('e-slug').value = slugify(el('e-name').value);
  });
  el('e-slug').addEventListener('input', () => { slugTouched = true; });
  el('e-category').addEventListener('change', () => {
    if (!pending && (removePhoto || !v.image)) previewCategory();
  });
  function previewCategory() {
    const cat = el('e-category').value;
    el('e-preview').style.background = SS.category(cat).tint;
    el('e-preview').innerHTML = SS.productImg({ category: cat }, true);
  }

  el('e-photo').addEventListener('change', async () => {
    const file = el('e-photo').files[0];
    if (!file) return;
    const hint = el('e-photo-hint');
    hint.textContent = 'Preparing photo…';
    hint.classList.remove('err');
    try {
      pending = { big: await resize(file, 900), small: await resize(file, 480) };
      removePhoto = false;
      el('e-preview').innerHTML = '<img src="' + URL.createObjectURL(pending.big) + '" alt="">';
      el('e-photo-remove').hidden = false;
      hint.textContent = 'New photo ready (' + Math.round(pending.big.size / 1024) + ' KB). It uploads when you save.';
    } catch (ex) {
      pending = null;
      hint.textContent = 'That file couldn’t be read as a photo. Choose a JPG, PNG or WebP image.';
      hint.classList.add('err');
    }
    el('e-photo').value = '';
  });
  el('e-photo-remove').addEventListener('click', () => {
    pending = null;
    removePhoto = !!v.image;
    previewCategory();
    el('e-photo-remove').hidden = true;
    el('e-photo-hint').textContent = 'The category photo will be used.';
  });

  const close = () => { if (!busy) d.close(); };
  el('e-cancel').addEventListener('click', close);
  d.addEventListener('cancel', (e) => { if (busy) e.preventDefault(); });
  d.addEventListener('close', () => d.remove());

  if (!isNew) {
    el('e-delete').addEventListener('click', () => { el('e-confirm').hidden = false; el('e-confirm-no').focus(); });
    el('e-confirm-no').addEventListener('click', () => { el('e-confirm').hidden = true; });
    el('e-confirm-yes').addEventListener('click', async () => {
      busy = true;
      el('e-confirm-yes').disabled = true;
      try {
        await F.deleteDoc(F.doc(db, 'products', p.id));
        removeFiles(p.imagePaths);
        SS.forgetCatalog();
        busy = false;
        d.close();
        SS.toast(p.name + ' deleted');
        await loadProducts();
      } catch (ex) {
        busy = false;
        el('e-confirm-yes').disabled = false;
        showError(friendly(ex));
      }
    });
  }

  function fieldError(id, msg) {
    const err = el(id + '-err');
    err.textContent = msg;
    err.hidden = false;
    el(id).setAttribute('aria-invalid', 'true');
    el(id).focus();
    return false;
  }
  function showError(msg) {
    el('e-err').textContent = msg;
    el('e-err').hidden = false;
  }

  function collect() {
    if (!SS.validate(form)) return null;
    const f = form.elements;
    const price = Number(f.price.value);
    const oldPrice = f.oldPrice.value.trim() ? Number(f.oldPrice.value) : null;
    const stock = f.stock.value.trim() ? Number(f.stock.value) : 0;
    const rating = f.rating.value.trim() ? Number(f.rating.value) : 4.8;
    const order = f.order.value.trim() ? Number(f.order.value) : 0;
    const slug = f.slug.value.trim().toLowerCase();
    if (isNew && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return fieldError('e-slug', 'Use lowercase letters, numbers and single dashes, like 3kw-grid-tie-inverter.') && null;
    if (!(price > 0)) return fieldError('e-price', 'Enter a price above zero.') && null;
    if (oldPrice != null && !(oldPrice > price)) return fieldError('e-old', 'The old price must be higher than the price, or leave it empty.') && null;
    if (!Number.isInteger(stock) || stock < 0) return fieldError('e-stock', 'Enter a whole number, 0 or more.') && null;
    if (!(rating >= 0 && rating <= 5)) return fieldError('e-rating', 'Enter a rating from 0 to 5.') && null;
    if (!Number.isInteger(order) || order < 0) return fieldError('e-order', 'Enter a whole number, 0 or more.') && null;
    return {
      name: f.name.value.trim(), slug, category: f.category.value, warranty: f.warranty.value.trim(),
      price, oldPrice, spec: f.spec.value.trim(), description: f.description.value.trim(),
      stock, rating, order, active: f.active.checked, featured: f.featured.checked
    };
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy) return;
    el('e-err').hidden = true;
    const data = collect();
    if (!data) return;
    const id = isNew ? data.slug : p.id;
    const saveBtn = el('e-save');
    busy = true;
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving…';
    let uploaded = [];
    try {
      if (isNew && (await F.getDoc(F.doc(db, 'products', id))).exists()) {
        busy = false;
        fieldError('e-slug', 'Another product already uses this web address. Change it slightly.');
        return;
      }
      let photo = { image: v.image || '', thumb: v.thumb || '', imagePaths: v.imagePaths || [] };
      const oldPaths = photo.imagePaths.slice();
      if (pending) {
        saveBtn.textContent = 'Uploading photo…';
        const ext = pending.big.type === 'image/webp' ? 'webp' : 'jpg';
        const stamp = Date.now();
        const big = await upload('products/' + id + '/' + stamp + '-900.' + ext, pending.big);
        uploaded.push(big.path);
        const small = await upload('products/' + id + '/' + stamp + '-480.' + ext, pending.small);
        uploaded.push(small.path);
        photo = { image: big.url, thumb: small.url, imagePaths: uploaded.slice() };
      } else if (removePhoto) {
        photo = { image: '', thumb: '', imagePaths: [] };
      }
      saveBtn.textContent = 'Saving…';
      await F.setDoc(F.doc(db, 'products', id), toDoc(Object.assign({}, data, photo), { createdAt: (p && p.createdAt) || F.serverTimestamp() }));
      if (pending || removePhoto) removeFiles(oldPaths);
      SS.forgetCatalog();
      busy = false;
      d.close();
      SS.toast((isNew ? 'Added ' : 'Saved ') + data.name);
      await loadProducts();
    } catch (ex) {
      removeFiles(uploaded);
      busy = false;
      showError(friendly(ex));
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = isNew ? 'Add product' : 'Save changes';
    }
  });

  d.showModal();
  el(isNew ? 'e-name' : 'e-price').focus();
}

start().catch((ex) => {
  show('setup');
  $('setup').querySelector('h2').textContent = 'Couldn’t load Firebase';
  $('setup').querySelector('p').textContent = friendly(ex) + ' If you’re offline, reconnect and reload this page.';
});
