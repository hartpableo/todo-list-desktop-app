import {invoke} from "@tauri-apps/api/core";
import {MessageInterface, Todo} from "./interface.ts";
import {setTodoForm, setTodoInput, TODO_ITEMS, todoForm, todoFormWrapper, todoInput, todoItemsWrapper} from "./main.ts";
import {MessageTypeEnum} from "./enum.ts";

export function $<T extends Element = Element>(
  selector: string,
  parent: ParentNode = document
): T | null {
  return parent.querySelector(selector)
}

export function $$<T extends Element = Element>(
  selector: string,
  parent: ParentNode = document
): NodeListOf<T> | null {
  return parent.querySelectorAll(selector)
}

export function $t(name: string): DocumentFragment | undefined {
  const tplElement = $(`[data-tpl=${name}]`) as HTMLTemplateElement | null
  return tplElement?.content.cloneNode(true) as DocumentFragment | undefined
}

export function fillParts(
  root: Element | DocumentFragment,
  data: Record<string, unknown>
) {
  let parts: Element[] = Array.from($$('[data-part]', root) ?? [])

  if (root instanceof Element && root.matches?.('[data-part]')) {
    parts.push(root)
  }

  for (let el of parts) {
    const key = el.getAttribute('data-part')
    if (!key || !(key in data)) {
      continue
    }

    const value = data[key]
    if (value === null) {
      continue
    }

    if (value instanceof Node) {
      el.replaceChildren(value)
    } else if (typeof value === 'object') {
      for (const [attr, attrVal] of Object.entries(value)) {
        if (attrVal !== null) {
          el.setAttribute(attr, String(attrVal))
        }
      }
    } else {
      el.textContent = String(value)
    }
  }
}

export function must<T>(
  value: T | null | undefined,
  message: string
): T {
  if (value == null) {
    throw new Error(message);
  }

  return value;
}

export function showMessage(messages: MessageInterface[]) {
  const wrapper = must($("#messages"), "Messages wrapper element not found")
  wrapper.innerHTML = ""

  const itemsWrapperFrag = document.createDocumentFragment()
  messages.forEach(function (msg) {
    const item = document.createElement("div")
    item.dataset.type = msg.type
    item.textContent = msg.message
    itemsWrapperFrag.append(item)
  })
  wrapper.append(itemsWrapperFrag)
}

export async function refresh() {
  // Clear form input field
  todoInput.value = ""

  const list = document.createElement("ol")
  list.id = "tasks-list"
  list.className = "tasks-list"

  // Todo Items
  TODO_ITEMS.forEach(function (todoItem) {
    const itemEl = must(
      $t("todo-item"),
      "Todo Item template not found"
    )
    fillParts(itemEl, {
      content: todoItem.text
    })
    list.append(itemEl)
  })
  todoItemsWrapper.replaceChildren(list)
}

function renderForm() {
  if (!todoForm || !todoInput) {
    const formFrag = must(
      $t("todo-form"),
      "Note form template not found"
    )
    setTodoForm(must(
      $("form", formFrag),
      "Note form element not found"
    ))
    setTodoInput(must(
      $("[name=todo_text]", todoForm),
      "Note form input not found"
    ))
  }

  todoForm.addEventListener("submit", async function (event) {
    event.preventDefault()

    const submitBtn = must(
      $("button[type=submit]", todoForm),
      "Submit button not found"
    ) as HTMLButtonElement

    try {
      submitBtn.setAttribute("disabled", "")
      const todoItem: Todo = await invoke("create_todo_item", {
        todoText: todoInput.value
      })
      TODO_ITEMS.push(todoItem)
      await refresh()
    } catch (e) {
      console.error(e)
      showMessage([
        {
          type: MessageTypeEnum.Error,
          message: "An error occurred on form submission"
        }
      ])
    } finally {
      submitBtn.removeAttribute("disabled")
    }
  })

  todoFormWrapper.append(todoForm)
}

export default renderForm