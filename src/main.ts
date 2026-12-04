import { invoke } from "@tauri-apps/api/core";

window.addEventListener("DOMContentLoaded", async () => {
  let root = document.getElementById("root")

  if (!root) {
    return
  }

  let greeting = await invoke("greet", {
    name: "Hart",
  })

  root.innerHTML = `
    <h1>${greeting}</h1>
  `
});
