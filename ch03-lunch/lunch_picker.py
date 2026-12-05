#!/usr/bin/env python3
"""Pick a lunch menu from a short, balanced list."""

import random
from datetime import date


MENUS = [
    "된장찌개",
    "비빔밥",
    "돈가스",
    "제육볶음",
    "칼국수",
    "초밥",
    "햄버거",
    "쌀국수",
    "순두부찌개",
    "샐러드볼",
]


def main():
    recommendation = random.choice(MENUS)
    today = date.today().isoformat()
    print(f"{today} 오늘의 점심은 {recommendation}!\n")
    
    print("후보 메뉴")
    for number, menu in enumerate(MENUS, start=1):
        print(f"  {number:2}. {menu}")


if __name__ == "__main__":
    main()
