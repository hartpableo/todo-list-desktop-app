// https://youtu.be/KhAkFqUi9l0?si=EzLpkxv1Ap9aDC9D&t=1118
import renderForm, {$, must, refresh} from "./utils.ts"
import {Todo} from "./interface.ts";
import {invoke} from "@tauri-apps/api/core";

export let TODO_ITEMS: Todo[] = [];

export let root: Element
export let todoFormWrapper: Element
export let todoItemsWrapper: Element
export let todoForm: DocumentFragment | Element;
export let setTodoForm = (el: DocumentFragment | Element) => todoForm = el;
// @todo: set global input field variable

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
    TODO_ITEMS = [...TODO_ITEMS, ...todoItems]
  } catch (e) {
    console.error(e)
  }

  renderForm()

  await refresh()
});
