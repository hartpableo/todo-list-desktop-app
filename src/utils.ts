import {invoke} from "@tauri-apps/api/core";
import {MessageInterface, Todo} from "./interface.ts";
import {
  setTagInput,
  setTodoForm,
  setTodoInput, setTodoItems,
  tagInput,
  TODO_ITEMS,
  todoForm,
  todoFormWrapper,
  todoInput,
  todoItemsWrapper
} from "./main.ts";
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
  tagInput.value = ""

  if (!TODO_ITEMS.length) {
    todoItemsWrapper.innerHTML = `
      <h4 style="margin-block: .75em; text-align: center; width: 100%;">No todo items yet...</h4>
    `
    return Promise.resolve()
  }

  const list = document.createElement("ol")
  list.id = "tasks-list"
  list.className = "tasks-list"

  // Todo Items
  TODO_ITEMS.forEach(function (todoItem) {
    const itemFrag = must(
      $t("todo-item"),
      "Todo Item template not found"
    )
    const itemEl = must(
      $("label", itemFrag),
      "Todo Item element not found"
    )
    itemEl.id = `todo-${String(todoItem.id)}`
    itemEl.className = "todo-item"
    itemEl.setAttribute("data-id", String(todoItem.id))
    fillParts(itemEl, {
      content: todoItem.text,
      tag: todoItem.tag
    })
    list.append(itemEl)
  })
  todoItemsWrapper.replaceChildren(list)
}

export function renderForm() {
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
    setTagInput(must(
      $("[name=todo_tag]", todoForm),
      "Note form tag input not found"
    ))
  }

  todoForm.addEventListener("submit", async function (event) {
    event.preventDefault()

    const submitBtn = must(
      $("button[type=submit]", todoForm),
      "Submit button not found"
    ) as HTMLButtonElement

    try {
      const inputValue = todoInput.value
      if (!inputValue) {
        throw new Error("Todo text must not be empty")
      }

      submitBtn.setAttribute("disabled", "")
      const todoItem: Todo = await invoke("create_todo_item", {
        todoText: inputValue,
        tag: tagInput.value
      })
      TODO_ITEMS.push(todoItem)
      await refresh()
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e)
      console.error(message)
      showMessage([
        {
          type: MessageTypeEnum.Error,
          message: message
        }
      ])
    } finally {
      submitBtn.removeAttribute("disabled")
    }
  })

  todoFormWrapper.append(todoForm)
}

export async function deleteTodoItem(id: number) {
  const todoId = Number(id)
  try {
    const removed = await invoke("delete_todo_item", {
      todoId
    }) as Todo

    setTodoItems(TODO_ITEMS.filter(function (item) {
      return item.id !== todoId
    }))

    showMessage([{
      type: MessageTypeEnum.Info,
      message: `Todo item removed: ${removed.text}`
    }])
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e)
    console.error(message)
    showMessage([
      {
        type: MessageTypeEnum.Error,
        message: message
      }
    ])
  } finally {
    await refresh()
  }
}