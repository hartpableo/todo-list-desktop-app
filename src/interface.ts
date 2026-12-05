import {MessageTypeEnum} from "./enum.ts";

export interface Todo {
  id: number
  text: string
  done: boolean,
  tag?: string
}

export interface MessageInterface {
  type: MessageTypeEnum
  message: string
}