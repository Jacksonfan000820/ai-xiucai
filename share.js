"use strict";
function checkPost(raw, owner, posts) {
  const link = raw.trim();
  const match = /^https:\/\/(?:(?:www|mobile)\.)?(?:x|twitter)\.com\/([a-z0-9_]{1,15})\/status\/([1-9][0-9]{14,19})(?:\/(?:photo|video)\/[1-9])?\/?(?:[?#][^\s]*)?$/i.exec(link);
  if (!match) return "请复制完整的 X 帖子链接，主页、短网址和截图都无法识别。";
  if (match[1].toLowerCase() !== owner.toLowerCase()) return "作者不符，请从 @" + owner + " 的原帖复制链接。";
  if (!posts.includes(match[2])) return "这条帖子尚未关联本页。可用下方的原帖链接，或直接阅读公开教程。";
  return "";
}
if (typeof module !== "undefined") module.exports = checkPost;
if (typeof document !== "undefined") {
  const form = document.querySelector("#checkpost");
  const input = document.querySelector("#posturl");
  const message = document.querySelector("#feedback");
  const choices = document.querySelector("#destinations");
  function check() {
    const error = checkPost(input.value, form.dataset.owner, form.dataset.posts.split(","));
    input.setAttribute("aria-invalid", String(Boolean(error)));
    message.textContent = error;
    if (error) return;
    form.hidden = true;
    choices.hidden = false;
    input.value = "";
    choices.querySelector("h2").focus();
  }
  form.addEventListener("submit", e => {e.preventDefault(); check();});
  input.addEventListener("input", e => {
    message.textContent = "";
    input.removeAttribute("aria-invalid");
    if (e.inputType === "insertFromPaste") check();
  });
  document.querySelector("#pastepost").onclick = async () => {
    try { input.value = await navigator.clipboard.readText(); check(); }
    catch { input.focus(); message.textContent = "浏览器没有提供剪贴板，请长按输入框粘贴。"; }
  };
  document.querySelector("#again").onclick = () => {
    choices.hidden = true;
    form.hidden = false;
    input.focus();
  };
}
