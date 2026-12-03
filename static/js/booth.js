"use strict";

const MAX_PHOTOS = 4;
const FILTERS = ["none", "grayscale", "sepia", "warm", "cool", "vivid"];
const SIZES = [
  { id: "original", label: "Original 640 x 480", width: 640, height: 480, orientation: "landscape" },
  { id: "square", label: "Square 1080 x 1080", width: 1080, height: 1080, orientation: "landscape" },
  { id: "portrait", label: "Portrait 1080 x 1350", width: 1080, height: 1350, orientation: "portrait" },
  { id: "landscape", label: "Landscape 1080 x 566", width: 1080, height: 566, orientation: "landscape" },
  { id: "story", label: "Story 1080 x 1920", width: 1080, height: 1920, orientation: "portrait" },
  { id: "fb-post", label: "FB Post 1200 x 630", width: 1200, height: 630, orientation: "landscape" },
  { id: "profile", label: "Profile 320 x 320", width: 320, height: 320, orientation: "landscape" },
  { id: "custom", label: "Custom...", width: 640, height: 480, orientation: "landscape" },
];
const COMMON_TEMPLATES = ["classic-strip", "polaroid", "grid-2x2"];
const COMMON_SIZES = ["original", "square", "story"];
const COMMON_FILTERS = 3;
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
  orientation: "landscape",
  sizeId: "original",
  customWidth: 640,
  customHeight: 480,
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
      orientation: state.orientation,
      sizeId: state.sizeId,
      customWidth: state.customWidth,
      customHeight: state.customHeight,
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
  if (saved.orientation === "portrait" || saved.orientation === "landscape") {
    state.orientation = saved.orientation;
  }
  if (saved.sizeId && SIZES.some(function (size) { return size.id === saved.sizeId; })) {
    state.sizeId = saved.sizeId;
  }
  if (typeof saved.customWidth === "number") {
    state.customWidth = saved.customWidth;
  }
  if (typeof saved.customHeight === "number") {
    state.customHeight = saved.customHeight;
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
const mirrorBtn = document.getElementById("mirror");
const photoList = document.getElementById("photo-list");
const photoEmpty = document.getElementById("photo-empty");
const photoCount = document.getElementById("photo-count");
const templateChips = document.getElementById("template-chips");
const orientationChips = document.getElementById("orientation-chips");
const sizeChips = document.getElementById("size-chips");
const customSize = document.getElementById("custom-size");
const customWidth = document.getElementById("custom-width");
const customHeight = document.getElementById("custom-height");
const applySizeBtn = document.getElementById("apply-size");
const resetBtn = document.getElementById("reset-mpb");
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
  render_orientation_chips();
  render_size_chips();
  bind_events();
  add_panel_controls();
  update_template_display();
  apply_camera_filter();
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
  mirrorBtn.addEventListener("click", toggle_mirror);
  applySizeBtn.addEventListener("click", apply_custom_size);
  resetBtn.addEventListener("click", reset_mpb);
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

function add_panel_controls() {
  const fullIcon = '<img src="' + window.MPB_ASSETS.fullscreen + '" alt="">';

  document.querySelectorAll(".mpb-panel").forEach(function (panel) {
    const full = document.createElement("button");
    full.type = "button";
    full.className = "mpb-panel-btn mpb-panel-btn-right";
    full.title = "Fullscreen section";
    full.setAttribute("aria-label", "Fullscreen section");
    full.innerHTML = fullIcon;
    full.addEventListener("click", function () {
      toggle_panel_maximize(panel);
    });

    panel.appendChild(full);
  });
}

function toggle_panel_maximize(panel) {
  const grid = panel.parentElement;
  const panels = Array.prototype.filter.call(grid.children, function (child) {
    return child.classList.contains("mpb-panel");
  });
  const wasMaximized = panel.classList.contains("is-maximized");

  panels.forEach(function (item) {
    item.classList.remove("is-maximized");
    item.classList.remove("is-hidden");
  });

  if (wasMaximized) {
    return;
  }

  panel.classList.add("is-maximized");
  panels.forEach(function (item) {
    if (item !== panel) {
      item.classList.add("is-hidden");
    }
  });
}

function toggle_mirror() {
  state.mirror = !state.mirror;
  cameraWrap.classList.toggle("is-mirrored", state.mirror);
  mirrorBtn.classList.toggle("is-active", state.mirror);
}

function apply_camera_filter() {
  cameraEl.style.filter = CSS_FILTERS[state.filter] || "none";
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
      apply_camera_filter();
    });
    filterChips.appendChild(button);
  }
}

function render_edit_chips() {
  editFilters.innerHTML = "";
  for (let index = 0; index < FILTERS.length; index += 1) {
    const name = FILTERS[index];
    const button = document.createElement("button");
    button.type = "button";
    button.className = "mpb-chip";
    button.textContent = name[0].toUpperCase() + name.slice(1);
    if (index >= COMMON_FILTERS) {
      button.classList.add("is-extra");
    }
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
    remove.title = "Remove from preview";
    const closeIcon = document.createElement("img");
    closeIcon.src = window.MPB_ASSETS.close;
    closeIcon.alt = "";
    remove.appendChild(closeIcon);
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
    if (!COMMON_TEMPLATES.includes(id)) {
      button.classList.add("is-extra");
    }
    if (state.templateId === id) {
      button.classList.add("is-active");
    }
    button.addEventListener("click", function () {
      select_template(id);
    });
    templateChips.appendChild(button);
  }
}

function render_orientation_chips() {
  orientationChips.innerHTML = "";
  for (const name of ["landscape", "portrait"]) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "mpb-chip";
    button.textContent = name[0].toUpperCase() + name.slice(1);
    if (state.orientation === name) {
      button.classList.add("is-active");
    }
    button.addEventListener("click", function () {
      state.orientation = name;
      render_orientation_chips();
      update_template_display();
      render_preview();
      save_state();
    });
    orientationChips.appendChild(button);
  }
}

function render_size_chips() {
  sizeChips.innerHTML = "";
  for (const size of SIZES) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "mpb-chip";
    button.textContent = size.label;
    if (!COMMON_SIZES.includes(size.id)) {
      button.classList.add("is-extra");
    }
    if (state.sizeId === size.id) {
      button.classList.add("is-active");
    }
    button.addEventListener("click", function () {
      select_size(size.id);
    });
    sizeChips.appendChild(button);
  }
  sync_custom_size();
}

function sync_custom_size() {
  customSize.hidden = state.sizeId !== "custom";
  customWidth.value = state.customWidth;
  customHeight.value = state.customHeight;
}

function select_size(id) {
  state.sizeId = id;
  const size = SIZES.find(function (item) {
    return item.id === id;
  });
  if (size) {
    state.orientation = size.orientation;
  }
  render_size_chips();
  render_orientation_chips();
  update_template_display();
  render_preview();
  save_state();
}

function apply_custom_size() {
  const width = Math.min(4000, Math.max(100, Number(customWidth.value) || 0));
  const height = Math.min(4000, Math.max(100, Number(customHeight.value) || 0));
  state.customWidth = width;
  state.customHeight = height;
  customWidth.value = width;
  customHeight.value = height;
  update_template_display();
  render_preview();
  save_state();
}

function select_template(id) {
  state.templateId = id;
  render_template_chips();
  update_template_display();
  render_preview();
  save_state();
}

function swap_size(size) {
  const match = String(size).match(/^(\d+)\s*x\s*(\d+)\s*in$/);
  if (!match) {
    return size;
  }
  return match[2] + " x " + match[1] + " in";
}

function effective_template() {
  const base = window.MPB_TEMPLATES[state.templateId];
  if (!base) {
    return null;
  }
  const template = Object.assign({}, base);
  template.orientation = state.orientation || base.orientation;

  if (state.sizeId === "custom") {
    template.width = state.customWidth;
    template.height = state.customHeight;
    template.size = state.customWidth + " x " + state.customHeight + " px";
    return template;
  }

  const size = SIZES.find(function (item) {
    return item.id === state.sizeId;
  });
  if (size) {
    let width = size.width;
    let height = size.height;
    if (template.orientation === "portrait" && width > height) {
      width = size.height;
      height = size.width;
    } else if (template.orientation === "landscape" && height > width) {
      width = size.height;
      height = size.width;
    }
    template.width = width;
    template.height = height;
    template.size = width + " x " + height + " px";
  } else if (state.orientation && state.orientation !== base.orientation) {
    template.width = base.height;
    template.height = base.width;
    template.size = swap_size(base.size);
  }
  return template;
}

function update_template_display() {
  const template = effective_template();
  if (!template) {
    return;
  }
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

    item.appendChild(actions);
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
  const template = effective_template();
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
  const count = Math.max(images.length, 1);
  const slotHeight = (template.height - margin * 2 - gap * (count - 1)) / count;
  const slotWidth = template.width - margin * 2;

  for (let index = 0; index < count; index += 1) {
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
  const count = Math.max(images.length, 1);
  const columns = count === 1 ? 1 : 2;
  const rows = Math.ceil(count / columns);
  const cellWidth = (template.width - margin * 2 - gap * (columns - 1)) / columns;
  const cellHeight = (template.height - margin * 2 - gap * (rows - 1)) / rows;

  for (let index = 0; index < count; index += 1) {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const x = margin + column * (cellWidth + gap);
    const y = margin + row * (cellHeight + gap);
    draw_slot(ctx, images[index], x, y, cellWidth, cellHeight);
  }
}

function draw_film(ctx, template, images) {
  const margin = 30;
  const gap = 16;
  const count = Math.max(images.length, 1);
  const slotWidth = (template.width - margin * 2 - gap * (count - 1)) / count;
  const slotHeight = template.height - margin * 2;

  for (let index = 0; index < count; index += 1) {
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
    ctx.fillText("PREVIEW", x + width / 2, y + height / 2);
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
  const template = effective_template();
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
      body: JSON.stringify({
        template: state.templateId,
        orientation: state.orientation,
        size: effective_template().size,
        image: image,
      }),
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
  shareLink.hidden = true;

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

async function load_code() {
  let value = codeInput.value.trim().toUpperCase();
  if (value.startsWith("MPB-")) {
    value = value.slice(4);
  }

  shareLink.innerHTML = "";
  shareLink.hidden = true;

  if (!value) {
    return;
  }

  const url = "/s/" + encodeURIComponent(value);
  try {
    const response = await fetch(url, { method: "HEAD" });
    if (!response.ok) {
      throw new Error("not found");
    }
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.textContent = "Open share page";
    shareLink.appendChild(link);
    shareLink.hidden = false;
  } catch (error) {
    shareLink.textContent = "Code not found.";
    shareLink.hidden = false;
  }
}

function reset_mpb() {
  localStorage.removeItem(STORAGE_KEY);

  state.photos = [];
  state.editedIds = [];
  state.selectedId = null;
  state.templateId = Object.keys(window.MPB_TEMPLATES)[0];
  state.orientation = "landscape";
  state.sizeId = "original";
  state.filter = "none";
  state.editFilter = "none";
  state.mirror = false;
  state.savedCode = null;
  state.saving = false;

  cameraWrap.classList.remove("is-mirrored");
  mirrorBtn.classList.remove("is-active");

  qrEl.innerHTML = "";
  qrEmpty.hidden = false;
  shareLink.innerHTML = "";
  shareLink.hidden = true;
  downloadQrBtn.hidden = true;
  codeInput.value = "";

  editImage.hidden = true;
  editImage.removeAttribute("src");

  apply_camera_filter();
  render_filter_chips();
  render_template_chips();
  render_orientation_chips();
  render_size_chips();
  update_template_display();
  refresh_views();
}

init();
