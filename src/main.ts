import {$, $t, must} from "./utils.ts"
import {invoke} from "@tauri-apps/api/core";
// https://youtu.be/KhAkFqUi9l0?si=EzLpkxv1Ap9aDC9D&t=1118

window.addEventListener("DOMContentLoaded", async () => {
  let root = must(
    $("#root"),
    "Root element not found"
  )
  const noteFormFragment = must(
    $t("note-form"),
    "Note form template not found"
  )

  root.append(noteFormFragment)

  const noteForm = must(
    $("#note-form", root),
    "Note form element not found"
  ) as HTMLFormElement

  noteForm.addEventListener("submit", async function (event) {
    event.preventDefault()

    const inputField = must(
      $("[name=todo_text]", noteForm),
      "Todo input field not found"
    ) as HTMLInputElement

    try {
      const todoItem: Todo = await invoke("create_todo_item", {
        todoText: inputField.value
      })

      root.insertAdjacentHTML("beforeend", `
      <article style="margin-block: 1rem;">
        <h1>${todoItem.id} ${todoItem.text}</h1>
      </article>
    `)
    } catch (e) {
      console.error(e)
    }
  })

  const todoItems = getAllTodoItems()
    .then(function(r) {
      const frag = document.createDocumentFragment();
      r.forEach(function (e) {
        frag.insertAdjacentHTML("beforeend", `
          <article style="margin-block: 1rem;">
            <h1>${todoItem.id} ${todoItem.text}</h1>
          </article>
        `)
      })
      root.append(frag)
    })
});

async function getAllTodoItems(): Todo[] {
  try {
    const items = await invoke("get_todo_items");
    return items;
  } catch (e) {
    console.error(e)
  }
}
