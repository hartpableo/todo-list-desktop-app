import {$, $t, must} from "./utils.ts"
import {invoke} from "@tauri-apps/api/core";
import {Todo} from "./interface.ts";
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

  const todoItems = await getAllTodoItems()

  if (!todoItems) {
    console.error("Todo Items not fetched")
    return
  }

  const frag = document.createDocumentFragment()
  todoItems.forEach(function (item) {
    const itemEl = document.createElement("article")
    itemEl.style.marginBlock = "1rem"
    itemEl.innerHTML = `<h3>${item.id} ${item.text}</h3>`
    frag.append(itemEl)
  })
  root.append(frag)
});

async function getAllTodoItems(): Promise<Todo[] | undefined> {
  try {
    return await invoke("get_todo_items");
  } catch (e) {
    console.error(e)
  }
}
