import {$, $t, must} from "./utils.ts"
import {invoke} from "@tauri-apps/api/core";

interface Todo {
  id: number
  text: string
  done: boolean
}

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

    const todoItem: Todo = await invoke("create_todo_item", {
      todoText: inputField.value
    })

    root.insertAdjacentHTML("beforeend", `
      <article style="margin-block: 1rem;">
        <h1>${todoItem.id} ${todoItem.text}</h1>
      </article>
    `)
  })

  // let greeting = await invoke("greet", {
  //   name: "Hart",
  // })
  //
  // root.innerHTML = `
  //   <h1>${greeting}</h1>
  // `
});
