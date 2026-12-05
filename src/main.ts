import {$, $t, must, refresh} from "./utils.ts"
import {invoke} from "@tauri-apps/api/core";
import {Todo} from "./interface.ts";
// https://youtu.be/KhAkFqUi9l0?si=EzLpkxv1Ap9aDC9D&t=1118

export let root: Element
export let todoFormWrapper: Element
export let todoItemsWrapper: Element

window.addEventListener("DOMContentLoaded", async () => {
  root = must(
    $("#root"),
    "Root element not found"
  )

  todoItemsWrapper = must(
    $("#todo-items-loc"),
    "Todo Items wrapper element is not found"
  )

  const noteFormFragment = must(
    $t("todo-form"),
    "Note form template not found"
  )

  root.append(noteFormFragment)

  const noteForm = must(
    $("#todo-form", root),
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

  await refresh()

  // const todoItems = await getAllTodoItems()
  //
  // if (!todoItems) {
  //   console.error("Todo Items not fetched")
  //   return
  // }
  //
  // const frag = document.createDocumentFragment()
  // todoItems.forEach(function (item) {
  //   const itemEl = document.createElement("article")
  //   itemEl.style.marginBlock = "1rem"
  //   itemEl.innerHTML = `<h3>${item.id} ${item.text}</h3>`
  //   frag.append(itemEl)
  // })
  // root.append(frag)
});
