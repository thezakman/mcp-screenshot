// Pure CSS so the exported directory remains usable offline without script permissions.
export const galleryStyles = `
.tools,.pin,.empty{display:none}
h1,h2,.muted,.warning{overflow-wrap:anywhere;min-width:0}
@supports selector(:has(*)){
 @media screen {
  .summary{display:none}
  .tools{display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding:14px 0;margin:16px 0;border-block:1px solid #d4dde8}
  .tools fieldset{border:0;padding:0;margin:0;min-width:0;display:flex;align-items:center;flex-wrap:wrap;gap:6px}
  .tools legend{color:#526274;font-size:12px;font-weight:600;margin-bottom:6px}
  .tools label,.tools button,.pin{font:inherit;font-size:13px;display:inline-flex;align-items:center;gap:5px;background:white;border:1px solid #cdd7e3;padding:6px 10px;border-radius:8px;cursor:pointer}
  .tools button{align-self:end;margin-left:auto}
  .tools input,.pin input{margin:0;accent-color:#164bc0}
  .tools label:has(:checked),.pin:has(:checked){background:#e4efff;border-color:#729bdb;color:#123f89}
  label:focus-within,button:focus-visible{outline:3px solid #d97706;outline-offset:2px}
  article:has(.pin input:checked){border-color:#4178c6;box-shadow:0 0 0 1px #4178c6}
  article header{flex-wrap:wrap;gap:10px}
  article h2{min-width:min(100%,140px)}
  .gallery{display:grid;gap:18px;grid-template-columns:minmax(0,1fr)}
  .gallery article{margin:0;min-width:0}
  form:has(#grid:checked):not(:has(#compare:checked)) .gallery{grid-template-columns:repeat(auto-fit,minmax(min(290px,100%),1fr))}
  form:is(:has(#grid:checked),:has(#compare:checked)) header{display:grid;grid-template-columns:auto minmax(0,1fr);padding:14px;gap:10px}
  form:is(:has(#grid:checked),:has(#compare:checked)) h2{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  form:is(:has(#grid:checked),:has(#compare:checked)) .badge{grid-column:1/3;grid-row:2;justify-self:start}
  form:is(:has(#grid:checked),:has(#compare:checked)) .pin{grid-column:1/3;grid-row:2;justify-self:end}
  form:has(#grid:checked):not(:has(#compare:checked)) .body{display:none}
  form:has(#grid:checked):not(:has(#compare:checked)) img{height:190px}
  form:has(#grid:checked):not(:has(#compare:checked)) h2{font-size:16px}
  form:has(#compare:checked) article:not(:has(.pin input:checked)){display:none}
  form:has(#compare:checked):not(:has(.pin input:checked)) .empty{display:block}
  form:has(#compare:checked) img{height:clamp(160px,30vw,410px)}
  form:has(#compare:checked) dl{grid-template-columns:1fr}
  @media(max-width:360px){form:is(:has(#grid:checked),:has(#compare:checked)) .pin{grid-row:3;justify-self:start}}
  @media(min-width:820px){form:has(#compare:checked) .gallery{grid-template-columns:repeat(2,minmax(0,1fr))}}
 }
}`;
export function galleryControls(counts: [string, number][], total: number) {
  const status = counts
    .map(
      ([state, count]) =>
        `<label><input type="radio" name="filter" id="show-${state}">${state.replaceAll("_", " ")} · ${count}</label>`,
    )
    .join("");
  return `<div class="tools">
 <fieldset><legend>View</legend>
 <label><input type="radio" id="list" name="layout" checked>Details</label>
 <label><input type="radio" id="grid" name="layout">Thumbnails</label></fieldset>
 <fieldset><legend>Show</legend><label><input type="radio" id="all" name="filter" checked>All · ${total}</label>${status}
 <label><input type="radio" name="filter" id="compare">Compare selected</label></fieldset>
 <button type="reset">Reset</button></div>
 <p class="empty">Select images in Details or Thumbnails, then choose Compare selected.</p>`;
}
