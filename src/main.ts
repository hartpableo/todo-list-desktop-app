// https://youtu.be/KhAkFqUi9l0?si=EzLpkxv1Ap9aDC9D&t=1118
import {
  initForm,
  $,
  must,
  refresh,
  showMessage,
  deleteTodoItem,
  initHideDoneItemsToggle,
  updateDoneStatus,
  editTodoItem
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

    // Handle edit todo item
    const editBtn = target.closest(".edit")
    if (editBtn) {
      event.preventDefault()
      const itemEl = editBtn.closest(".todo-item") as HTMLElement | null
      if (!itemEl?.dataset.id) {
        return
      }
      const targetId = Number(itemEl.dataset.id)
      const todo = TODO_ITEMS.find((t) => t.id === targetId)
      const contentEl = itemEl.querySelector('[data-part="content"]')
      if (!todo || !contentEl) {
        return
      }

      const input = document.createElement("input")
      input.type = "text"
      input.className = "edit-input"
      input.value = todo.text
      contentEl.replaceWith(input)
      input.focus()
      input.select()

      let settled = false
      const saveEdit = async () => {
        if (settled) return
        settled = true
        const newText = input.value.trim()
        if (newText && newText !== todo.text) {
          await editTodoItem({ ...todo, text: newText })
        } else {
          await refresh()
        }
      }
      const cancelEdit = async () => {
        if (settled) return
        settled = true
        await refresh()
      }

      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault()
          saveEdit().then()
        } else if (e.key === "Escape") {
          e.preventDefault()
          cancelEdit().then()
        }
      })
      input.addEventListener("blur", () => {
        saveEdit().then()
      })
      return
    }

    // Handle mark todo item as done
    if (target.matches('.todo-item input[type="checkbox"]')) {
      const todoItemEl = target.closest(".todo-item") as HTMLElement | null
      if (!todoItemEl?.dataset.id) {
        return
      }
      event.preventDefault()
      const targetId = Number(todoItemEl.dataset.id)
      const checkbox = target as HTMLInputElement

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
