// https://youtu.be/KhAkFqUi9l0?si=EzLpkxv1Ap9aDC9D&t=1118
import {renderForm, $, must, refresh, showMessage, deleteTodoItem} from "./utils.ts"
import {Todo} from "./interface.ts";
import {invoke} from "@tauri-apps/api/core";
import {MessageTypeEnum} from "./enum.ts";

// Data
export let TODO_ITEMS: Todo[] = [];
export let setTodoItems = (newArray: Todo[]) => TODO_ITEMS = newArray

// DOM
export let root: Element
export let todoFormWrapper: Element
export let todoItemsWrapper: Element
export let todoForm: DocumentFragment | Element
export let setTodoForm = (el: DocumentFragment | Element) => todoForm = el
export let todoInput: HTMLInputElement;
export let setTodoInput = (el: HTMLInputElement) => todoInput = el
export let tagInput: HTMLInputElement;
export let setTagInput = (el: HTMLInputElement) => tagInput = el

window.addEventListener("DOMContentLoaded", async () => {
  root = must(
    $("#root"),
    "Root element not found"
  )

  todoItemsWrapper = must(
    $("#todo-items-loc"),
    "Todo Items wrapper element is not found"
  )

  todoFormWrapper = must(
    $("#todo-form-loc"),
    "Todo Form wrapper element is not found"
  )

  // Get todo items data
  try {
    const todoItems: Todo[] = await invoke("get_todo_items")
    TODO_ITEMS.push(...todoItems)
  } catch (e) {
    console.error(e)
    showMessage([
      {
        type: MessageTypeEnum.Error,
        message: "An error occurred when getting the Todo items"
      }
    ])
  }

  renderForm()

  await refresh()

  // Add event listener for "delete todo item" buttons
  document.addEventListener("click", function (event) {
    const target = event.target as Element
    const deleteBtn = target.closest(".delete")
    if (deleteBtn) {
      event.preventDefault()
      const item = deleteBtn.closest(".todo-item") as HTMLElement
      if (!item || item.dataset.id === null) {
        return
      }

      if (confirm("Remove this todo item?")) {
        deleteTodoItem(Number(item.dataset.id)).then()
      }
    }
  })
});
