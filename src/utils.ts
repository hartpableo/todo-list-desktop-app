import {invoke} from "@tauri-apps/api/core";
import {MessageInterface, Todo} from "./interface.ts";
import {
  setTagInput,
  setTodoForm,
  setTodoInput,
  setTodoItems,
  setHideDoneItems,
  tagInput,
  TODO_ITEMS,
  todoForm,
  todoInput,
  todoItemsWrapper,
  hideDoneItems,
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

let messageTimeoutId: ReturnType<typeof setTimeout> | undefined

export function showMessage(messages: MessageInterface[]) {
  const wrapper = must($("#messages"), "Messages wrapper element not found")
  wrapper.innerHTML = ""

  if (messageTimeoutId !== undefined) {
    clearTimeout(messageTimeoutId)
  }

  const itemsWrapperFrag = document.createDocumentFragment()
  messages.forEach(function (msg) {
    const item = document.createElement("div")
    item.dataset.type = msg.type
    item.textContent = msg.message
    itemsWrapperFrag.append(item)
  })
  wrapper.append(itemsWrapperFrag)

  messageTimeoutId = setTimeout(() => {
    wrapper.innerHTML = ""
    messageTimeoutId = undefined
  }, 5000)
}

export async function refresh() {
  // Clear form input field
  todoInput.value = ""
  tagInput.value = ""

  // Filter out done items if "hide done items" is enabled
  let items: Todo[] = hideDoneItems
    ? TODO_ITEMS.filter(item => !item.done)
    : TODO_ITEMS

  if (!items.length) {
    todoItemsWrapper.innerHTML = `
      <h4 style="margin-block: .75em; text-align: center; width: 100%;">No todo items yet...</h4>
    `
    return Promise.resolve()
  }

  const groupedItems = sortByTags(items)
  const fragment = document.createDocumentFragment()

  Object.entries(groupedItems).forEach(([tag, tagItems]) => {
    const tagGroup = document.createElement("section")
    tagGroup.className = "tag-group"

    const tagHeading = document.createElement("h5")
    tagHeading.className = "tag-heading"
    tagHeading.textContent = tag

    const list = document.createElement("ol")
    list.className = "tasks-list"

    // Todo Items
    tagItems.forEach(function (todoItem) {
      const itemFrag = must(
        $t("todo-item"),
        "Todo Item template not found"
      )
      const itemEl = must(
        $("div", itemFrag),
        "Todo Item element not found"
      )
      itemEl.id = `todo-${String(todoItem.id)}`
      itemEl.className = "todo-item"
      itemEl.setAttribute("data-id", String(todoItem.id))
      itemEl.setAttribute("data-done", String(todoItem.done ? "1" : "0"))

      fillParts(itemEl, {
        content: todoItem.text
      })

      const checkbox = must(
        $("input[type=checkbox]", itemEl),
        "Checkbox in todo item not found"
      ) as HTMLInputElement
      checkbox.checked = todoItem.done

      list.append(itemEl)
    })

    tagGroup.append(tagHeading, list)
    fragment.append(tagGroup)
  })

  todoItemsWrapper.replaceChildren(fragment)
}

export function initForm() {
  if (!todoForm || !todoInput || !tagInput) {
    setTodoForm(must(
      $("#todo-form"),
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

export function initHideDoneItemsToggle() {
  const toggle = must(
    $("[name=hide_done]"),
    "Hide done items toggle is not found"
  ) as HTMLInputElement

  toggle.addEventListener("change", async function () {
    setHideDoneItems(toggle.checked)
    await refresh()
  })
}

export async function updateDoneStatus(id: number): Promise<Todo | undefined> {
  try {
    const updatedItem = await invoke("update_todo_item_done_status", {
      todoId: id
    }) as Todo

    // Update item done status in state
    setTodoItems(TODO_ITEMS.map(function (item: Todo) {
      return item.id === updatedItem.id
        ? {...item, done: updatedItem.done}
        : item
    }))

    showMessage([{
      type: MessageTypeEnum.Info,
      message: `Marked as ${updatedItem.done ? "done" : "undone"}: ${updatedItem.text}`
    }])

    return updatedItem
  }  catch (e) {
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

export function sortByTags(todoItems: Todo[]) {
  const sortedItems: Record<string, Todo[]> = {};
  todoItems.forEach((item: Todo) => {
    const tag = item.tag ?? "general";
    sortedItems[tag] ??= [];
    sortedItems[tag].push(item);
  });
  return sortedItems;
}

export async function editTodoItem(todo: Todo): Promise<Todo | undefined> {
  try {
    const updatedItem = await invoke("edit_todo_item", {
      newTodo: todo
    }) as Todo

    setTodoItems(TODO_ITEMS.map(function (item: Todo) {
      return item.id === updatedItem.id ? updatedItem : item
    }))

    showMessage([{
      type: MessageTypeEnum.Info,
      message: `Updated: ${updatedItem.text}`
    }])

    return updatedItem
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