import {MessageTypeEnum} from "./enum.ts";

export interface Todo {
  id: number
  text: string
  done: boolean
}

export interface MessageInterface {
  type: MessageTypeEnum
  message: string
}