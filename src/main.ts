// https://youtu.be/KhAkFqUi9l0?si=EzLpkxv1Ap9aDC9D&t=1118
import {
  initForm,
  $,
  must,
  refresh,
  showMessage,
  deleteTodoItem,
  initHideDoneItemsToggle,
  updateDoneStatus
} from "./utils.ts"
import {Todo} from "./interface.ts";
import {invoke} from "@tauri-apps/api/core";
import {MessageTypeEnum} from "./enum.ts";

// Data
export let TODO_ITEMS: Todo[] = [];
export let setTodoItems = (newArray: Todo[]) => TODO_ITEMS = newArray

// DOM
export let todoItemsWrapper: Element
export let todoForm: DocumentFragment | Element
export let setTodoForm = (el: DocumentFragment | Element) => todoForm = el
export let todoInput: HTMLInputElement;
export let setTodoInput = (el: HTMLInputElement) => todoInput = el
export let tagInput: HTMLInputElement;
export let setTagInput = (el: HTMLInputElement) => tagInput = el

// State
export let hideDoneItems: boolean = false;
export let setHideDoneItems = (newValue: boolean) => hideDoneItems = newValue

window.addEventListener("DOMContentLoaded", async () => {
  todoItemsWrapper = must(
    $("#todo-items-loc"),
    "Todo Items wrapper element is not found"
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

  initForm()
  initHideDoneItemsToggle()

  await refresh()

  document.addEventListener("click", function (event) {
    const target = event.target instanceof Element ? event.target : null
    if (!target) return

    // Handle delete todo item
    const deleteBtn = target.closest(".delete")
    if (deleteBtn) {
      event.preventDefault()
      const item = deleteBtn.closest(".todo-item") as HTMLElement | null
      if (!item?.dataset.id) {
        return
      }

      if (confirm("Remove this todo item?")) {
        deleteTodoItem(Number(item.dataset.id)).then()
      }
      return
    }

    // Handle mark todo item as done
    const todoItemEl = target.closest(".todo-item") as HTMLElement | null
    if (todoItemEl) {
      event.preventDefault()
      if (!todoItemEl.dataset.id) {
        return
      }
      const targetId = Number(todoItemEl.dataset.id)
      const checkbox = must(
        $("input[type=checkbox]", todoItemEl),
        "Checkbox in todo item not found"
      ) as HTMLInputElement

      updateDoneStatus(targetId)
        .then((r: Todo | undefined) => {
          if (!r) {
            throw new Error("Error updating todo item's done status")
          }
          checkbox.checked = r.done
          todoItemEl.dataset.done = r.done ? "1" : "0"
        })
        .catch(console.error)
    }
  })
});
