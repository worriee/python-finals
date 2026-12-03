"use strict";

const MAX_PHOTOS = 4;
const FILTERS = ["none", "grayscale", "sepia", "warm", "cool", "vivid"];
const CSS_FILTERS = {
  none: "none",
  grayscale: "grayscale(1)",
  sepia: "sepia(0.85)",
  warm: "saturate(1.2) hue-rotate(-12deg) brightness(1.05)",
  cool: "saturate(1.1) hue-rotate(12deg) brightness(1.05)",
  vivid: "saturate(1.5) contrast(1.1)",
};

const state = {
  photos: [],
  editedIds: [],
  selectedId: null,
  templateId: Object.keys(window.MPB_TEMPLATES)[0],
  filter: "none",
  editFilter: "none",
  mirror: false,
  savedCode: null,
  saving: false,
};

let nextPhotoId = 1;
const STORAGE_KEY = "mpb-state";

function save_state() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      photos: state.photos,
      editedIds: state.editedIds,
      selectedId: state.selectedId,
      templateId: state.templateId,
      savedCode: state.savedCode,
    }));
  } catch (error) {
    console.warn("Could not save booth state.", error);
  }
}

function load_state() {
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
  } catch (error) {
    saved = null;
  }
  if (!saved) {
    return;
  }
  if (Array.isArray(saved.photos)) {
    state.photos = saved.photos;
  }
  if (Array.isArray(saved.editedIds)) {
    state.editedIds = saved.editedIds;
  }
  if (typeof saved.selectedId === "number") {
    state.selectedId = saved.selectedId;
  }
  if (saved.templateId && window.MPB_TEMPLATES[saved.templateId]) {
    state.templateId = saved.templateId;
  }
  if (typeof saved.savedCode === "string") {
    state.savedCode = saved.savedCode;
  }
  nextPhotoId = state.photos.reduce(function (max, photo) {
    return Math.max(max, photo.id);
  }, 0) + 1;
}
let previewRun = 0;

const cameraWrap = document.getElementById("camera-wrap");
const cameraEl = document.getElementById("camera");
const snapBtn = document.getElementById("snap");
const filterChips = document.getElementById("filter-chips");
const fullscreenCameraBtn = document.getElementById("fullscreen-camera");
const mirrorBtn = document.getElementById("mirror");
const photoList = document.getElementById("photo-list");
const photoEmpty = document.getElementById("photo-empty");
const photoCount = document.getElementById("photo-count");
const templateChips = document.getElementById("template-chips");
const orientationEl = document.getElementById("template-orientation");
const sizeEl = document.getElementById("template-size");
const previewCanvas = document.getElementById("preview");
const editImage = document.getElementById("edit-image");
const editEmpty = document.getElementById("edit-empty");
const editFilters = document.getElementById("edit-filters");
const editedList = document.getElementById("edited-list");
const saveBtn = document.getElementById("save");
const generateQrBtn = document.getElementById("generate-qr");
const qrEmpty = document.getElementById("qr-empty");
const qrEl = document.getElementById("qr");
const shareLink = document.getElementById("share-link");
const codeInput = document.getElementById("code-input");
const loadCodeBtn = document.getElementById("load-code");
const downloadQrBtn = document.getElementById("download-qr");
const viewer = document.getElementById("viewer");
const viewerImage = document.getElementById("viewer-image");

function init() {
  load_state();
  render_filter_chips();
  render_template_chips();
  bind_events();
  update_template_display();
  render_photos();
  render_editor();
  render_edited_list();
  render_preview();

  if (state.savedCode) {
    show_qr(state.savedCode, "/s/" + state.savedCode);
  }

  if (typeof Webcam === "undefined") {
    cameraEl.innerHTML = "<p class='mpb-empty'>Camera library did not load.</p>";
    return;
  }

  Webcam.set({ width: 640, height: 480, image_format: "png" });
  Webcam.attach("#camera");
}

function bind_events() {
  snapBtn.addEventListener("click", capture_photo);
  fullscreenCameraBtn.addEventListener("click", function () {
    cameraWrap.requestFullscreen();
  });
  mirrorBtn.addEventListener("click", toggle_mirror);
  saveBtn.addEventListener("click", save_edit);
  generateQrBtn.addEventListener("click", generate_qr);
  downloadQrBtn.addEventListener("click", download_final_image);
  loadCodeBtn.addEventListener("click", load_code);
  codeInput.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
      event.preventDefault();
      load_code();
    }
  });
  previewCanvas.addEventListener("click", show_preview_fullscreen);
}

function toggle_mirror() {
  state.mirror = !state.mirror;
  cameraWrap.classList.toggle("is-mirrored", state.mirror);
  mirrorBtn.classList.toggle("is-active", state.mirror);
}

function render_filter_chips() {
  filterChips.innerHTML = "";
  for (const name of FILTERS) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "mpb-chip";
    button.textContent = name[0].toUpperCase() + name.slice(1);
    if (state.filter === name) {
      button.classList.add("is-active");
    }
    button.addEventListener("click", function () {
      state.filter = name;
      render_filter_chips();
    });
    filterChips.appendChild(button);
  }
}

function render_edit_chips() {
  editFilters.innerHTML = "";
  for (const name of FILTERS) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "mpb-chip";
    button.textContent = name[0].toUpperCase() + name.slice(1);
    if (state.editFilter === name) {
      button.classList.add("is-active");
    }
    button.addEventListener("click", function () {
      state.editFilter = name;
      render_edit_chips();
      editImage.style.filter = CSS_FILTERS[state.editFilter] || "none";
    });
    editFilters.appendChild(button);
  }
}

function selected_photo() {
  return state.photos.find(function (photo) {
    return photo.id === state.selectedId;
  });
}

function start_edit(id) {
  const photo = state.photos.find(function (item) {
    return item.id === id;
  });
  if (!photo || photo.trashed) {
    return;
  }
  state.selectedId = id;
  state.editFilter = photo.filter;
  render_editor();
  save_state();
}

function reset_editor_selection() {
  state.selectedId = null;
  state.editFilter = "none";
  render_editor();
}

function render_editor() {
  const photo = selected_photo();
  const canEdit = Boolean(photo) && !photo.trashed;

  editImage.hidden = !canEdit;
  editEmpty.hidden = canEdit;
  editFilters.innerHTML = "";

  if (canEdit) {
    editImage.src = photo.dataUrl;
    editImage.style.filter = CSS_FILTERS[state.editFilter] || "none";
    render_edit_chips();
  }

  update_action_buttons();
}

function save_edit() {
  const photo = selected_photo();
  if (!photo || photo.trashed) {
    return;
  }

  photo.filter = state.editFilter;
  if (!state.editedIds.includes(photo.id)) {
    state.editedIds.push(photo.id);
  }
  refresh_views();
}

function remove_edited(id) {
  state.editedIds = state.editedIds.filter(function (photoId) {
    return photoId !== id;
  });
  render_edited_list();
  render_preview();
  update_action_buttons();
  save_state();
}

function render_edited_list() {
  editedList.innerHTML = "";
  for (const photo of edited_photos()) {
    const item = document.createElement("li");
    item.className = "mpb-edited";

    const image = document.createElement("img");
    image.src = photo.dataUrl;
    image.alt = "Edited photo";
    image.style.filter = CSS_FILTERS[photo.filter] || "none";
    image.addEventListener("click", function () {
      start_edit(photo.id);
    });
    item.appendChild(image);

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "mpb-x";
    remove.textContent = "×";
    remove.title = "Remove from preview";
    remove.addEventListener("click", function (event) {
      event.stopPropagation();
      remove_edited(photo.id);
    });
    item.appendChild(remove);

    editedList.appendChild(item);
  }
}

function refresh_views() {
  render_photos();
  render_editor();
  render_edited_list();
  render_preview();
  save_state();
}

function render_template_chips() {
  templateChips.innerHTML = "";
  for (const id of Object.keys(window.MPB_TEMPLATES)) {
    const template = window.MPB_TEMPLATES[id];
    const button = document.createElement("button");
    button.type = "button";
    button.className = "mpb-chip";
    button.textContent = template.label;
    if (state.templateId === id) {
      button.classList.add("is-active");
    }
    button.addEventListener("click", function () {
      select_template(id);
    });
    templateChips.appendChild(button);
  }
}

function select_template(id) {
  state.templateId = id;
  render_template_chips();
  update_template_display();
  render_preview();
  save_state();
}

function update_template_display() {
  const template = window.MPB_TEMPLATES[state.templateId];
  if (!template) {
    return;
  }
  orientationEl.textContent = template.orientation;
  sizeEl.textContent = template.size;
}

function capture_photo() {
  if (typeof Webcam === "undefined") {
    return;
  }
  if (state.photos.length >= MAX_PHOTOS) {
    alert("You can take up to " + MAX_PHOTOS + " photos.");
    return;
  }

  Webcam.snap(async function (dataUrl) {
    const finalUrl = state.mirror ? await mirror_image(dataUrl) : dataUrl;
    state.photos.push({
      id: nextPhotoId,
      dataUrl: finalUrl,
      filter: state.filter,
      trashed: false,
    });
    nextPhotoId += 1;
    refresh_views();
  });
}

function render_photos() {
  photoList.innerHTML = "";
  photoEmpty.hidden = state.photos.length > 0;
  photoCount.textContent = state.photos.length + " / " + MAX_PHOTOS;

  for (const photo of state.photos) {
    const item = document.createElement("li");
    item.className = "mpb-photo";
    if (photo.trashed) {
      item.classList.add("is-trashed");
    }

    const image = document.createElement("img");
    image.src = photo.dataUrl;
    image.alt = "Captured photo";
    image.style.filter = CSS_FILTERS[photo.filter] || "none";
    image.addEventListener("click", function () {
      if (!photo.trashed) {
        start_edit(photo.id);
      }
    });
    item.appendChild(image);

    if (photo.trashed) {
      const badge = document.createElement("span");
      badge.className = "mpb-photo-badge";
      badge.textContent = "Trashed";
      item.appendChild(badge);
    }

    const actions = document.createElement("div");
    actions.className = "mpb-photo-actions";

    if (!photo.trashed) {
      actions.appendChild(photo_button("Edit", function () {
        start_edit(photo.id);
      }));
    }

    if (photo.trashed) {
      actions.appendChild(photo_button("Restore", function () {
        photo.trashed = false;
        refresh_views();
      }));
    } else {
      actions.appendChild(photo_button("View", function () {
        show_viewer(photo.dataUrl, photo.filter);
      }));
      actions.appendChild(photo_button("Trash", function () {
        photo.trashed = true;
        if (state.selectedId === photo.id) {
          reset_editor_selection();
        }
        refresh_views();
      }));
    }

    actions.appendChild(photo_button("Delete", function () {
      delete_photo(photo.id);
    }));

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "mpb-x";
    remove.textContent = "×";
    remove.title = "Delete photo";
    remove.addEventListener("click", function () {
      delete_photo(photo.id);
    });

    item.appendChild(actions);
    item.appendChild(remove);
    photoList.appendChild(item);
  }

  update_action_buttons();
}

function photo_button(label, handler) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "mpb-mini";
  button.textContent = label;
  button.addEventListener("click", handler);
  return button;
}

function delete_photo(id) {
  state.photos = state.photos.filter(function (photo) {
    return photo.id !== id;
  });
  state.editedIds = state.editedIds.filter(function (photoId) {
    return photoId !== id;
  });
  if (state.selectedId === id) {
    state.selectedId = null;
    state.editFilter = "none";
  }
  refresh_views();
}

function edited_photos() {
  const photos = [];
  for (const id of state.editedIds) {
    const photo = state.photos.find(function (item) {
      return item.id === id;
    });
    if (photo && !photo.trashed) {
      photos.push(photo);
    }
  }
  return photos;
}

function update_action_buttons() {
  const photo = selected_photo();
  const hasSelection = Boolean(photo) && !photo.trashed;
  saveBtn.disabled = state.saving || !hasSelection;
  generateQrBtn.disabled = state.saving || edited_photos().length === 0;
}

async function render_preview() {
  const template = window.MPB_TEMPLATES[state.templateId];
  if (!template) {
    return;
  }

  const run = previewRun + 1;
  previewRun = run;

  previewCanvas.width = template.width;
  previewCanvas.height = template.height;
  const images = await load_images(edited_photos());

  if (run !== previewRun) {
    return;
  }

  draw_layout(previewCanvas.getContext("2d"), template, images);
  update_action_buttons();
}

function mirror_image(dataUrl) {
  return new Promise(function (resolve) {
    const image = new Image();
    image.onload = function () {
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext("2d");
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(image, 0, 0);
      resolve(canvas.toDataURL("image/png"));
    };
    image.src = dataUrl;
  });
}

function load_image(dataUrl) {
  return new Promise(function (resolve, reject) {
    const image = new Image();
    image.onload = function () {
      resolve(image);
    };
    image.onerror = reject;
    image.src = dataUrl;
  });
}

async function load_images(photos) {
  const loaded = [];
  for (const photo of photos) {
    const image = await load_image(photo.dataUrl);
    loaded.push({ image: image, filter: photo.filter });
  }
  return loaded;
}

function draw_layout(ctx, template, images) {
  ctx.filter = "none";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, template.width, template.height);

  if (template.layout === "strip") {
    draw_strip(ctx, template, images);
  } else if (template.layout === "polaroid") {
    draw_polaroid(ctx, template, images);
  } else if (template.layout === "grid") {
    draw_grid(ctx, template, images);
  } else if (template.layout === "film") {
    draw_film(ctx, template, images);
  }
}

function draw_strip(ctx, template, images) {
  const margin = 24;
  const gap = 18;
  const slotHeight = (template.height - margin * 2 - gap * 3) / 4;
  const slotWidth = template.width - margin * 2;

  for (let index = 0; index < template.slots; index += 1) {
    const x = margin;
    const y = margin + index * (slotHeight + gap);
    draw_slot(ctx, images[index], x, y, slotWidth, slotHeight);
  }
}

function draw_polaroid(ctx, template, images) {
  const margin = 60;
  const bottom = 260;
  draw_slot(ctx, images[0], margin, margin,
    template.width - margin * 2, template.height - margin - bottom);
}

function draw_grid(ctx, template, images) {
  const margin = 24;
  const gap = 18;
  const cell = (template.width - margin * 2 - gap) / 2;

  for (let index = 0; index < template.slots; index += 1) {
    const column = index % 2;
    const row = Math.floor(index / 2);
    const x = margin + column * (cell + gap);
    const y = margin + row * (cell + gap);
    draw_slot(ctx, images[index], x, y, cell, cell);
  }
}

function draw_film(ctx, template, images) {
  const margin = 30;
  const gap = 16;
  const slotWidth = (template.width - margin * 2 - gap * 3) / 4;
  const slotHeight = template.height - margin * 2;

  for (let index = 0; index < template.slots; index += 1) {
    const x = margin + index * (slotWidth + gap);
    draw_slot(ctx, images[index], x, margin, slotWidth, slotHeight);
  }
}

function draw_slot(ctx, item, x, y, width, height) {
  if (!item) {
    ctx.filter = "none";
    ctx.fillStyle = "#e6e1d8";
    ctx.fillRect(x, y, width, height);
    ctx.fillStyle = "#9a9387";
    ctx.font = "600 " + Math.round(width / 10) + "px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SAMPLE", x + width / 2, y + height / 2);
    return;
  }

  const image = item.image;
  const scale = Math.max(width / image.width, height / image.height);
  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;
  const offsetX = x + (width - drawWidth) / 2;
  const offsetY = y + (height - drawHeight) / 2;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
  ctx.filter = CSS_FILTERS[item.filter] || "none";
  ctx.drawImage(image, offsetX, offsetY, drawWidth, drawHeight);
  ctx.restore();
}

async function compose_image() {
  const template = window.MPB_TEMPLATES[state.templateId];
  const canvas = document.createElement("canvas");
  canvas.width = template.width;
  canvas.height = template.height;
  const images = await load_images(edited_photos());
  draw_layout(canvas.getContext("2d"), template, images);
  return canvas.toDataURL("image/png");
}

async function generate_qr() {
  if (state.saving || edited_photos().length === 0) {
    return;
  }

  state.saving = true;
  generateQrBtn.textContent = "Generating...";
  update_action_buttons();

  try {
    const image = await compose_image();
    const response = await fetch("/api/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ template: state.templateId, image: image }),
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Could not save the strip.");
    }

    show_qr(data.code, data.share_url);
  } catch (error) {
    alert(error.message || "Could not save the strip.");
  } finally {
    state.saving = false;
    generateQrBtn.textContent = "Generate QR";
    update_action_buttons();
  }
}

function show_qr(code, shareUrl) {
  state.savedCode = code;
  qrEl.innerHTML = "";
  qrEmpty.hidden = true;

  new QRCode(qrEl, {
    text: "MPB-" + code,
    width: 220,
    height: 220,
  });

  shareLink.innerHTML = "";
  const link = document.createElement("a");
  link.href = shareUrl;
  link.target = "_blank";
  link.textContent = "Open share page";
  shareLink.appendChild(link);

  downloadQrBtn.hidden = false;
  save_state();
}

async function download_final_image() {
  if (edited_photos().length === 0) {
    return;
  }

  const image = await compose_image();
  const link = document.createElement("a");
  link.download = (state.savedCode || "mpb") + ".png";
  link.href = image;
  link.click();
}

async function show_preview_fullscreen() {
  const image = await compose_image();
  show_viewer(image);
}

function show_viewer(src, filter) {
  viewerImage.src = src;
  viewerImage.style.filter = CSS_FILTERS[filter] || "none";
  viewer.showModal();
}

function load_code() {
  let value = codeInput.value.trim().toUpperCase();
  if (value.startsWith("MPB-")) {
    value = value.slice(4);
  }
  if (!value) {
    return;
  }
  window.location.href = "/s/" + encodeURIComponent(value);
}

init();
