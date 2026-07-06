import { Result, Option } from '@kiosk-pro/domain-core';

export function toBeOk<T>(result: Result<T, any>): boolean {
  return result.isOk;
}

export function toBeErr<T, E>(result: Result<T, E>): boolean {
  return result.isErr;
}

export function toBeSome<T>(option: Option<T>): boolean {
  return option.isSome;
}

export function toBeNone<T>(option: Option<T>): boolean {
  return option.isNone;
}

export function toBeValidMoney(amount: number): boolean {
  return Number.isInteger(amount) && amount >= 0;
}
