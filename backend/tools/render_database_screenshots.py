"""Render readable PNG snapshots from the SQLite schema-only deliverable.

This helper is for project presentation assets; Pillow is not a backend dependency.
Run with: python backend/tools/render_database_screenshots.py [path-to-sqlite-file]
"""

from __future__ import annotations

import sqlite3
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[1]
ARTIFACTS = ROOT / "artifacts" / "database"
SCREENSHOTS = ARTIFACTS / "screenshots"
DEFAULT_DATABASE = ARTIFACTS / "smart_scholarships_schema.sqlite3"

NAVY = (13, 45, 86)
BLUE = (33, 117, 185)
PALE_BLUE = (226, 241, 251)
INK = (32, 46, 61)
MUTED = (98, 113, 128)
GRID = (203, 215, 226)
WHITE = (255, 255, 255)
ALT = (246, 249, 252)

def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    name = "arialbd.ttf" if bold else "arial.ttf"
    path = Path("C:/Windows/Fonts") / name
    if path.exists():
        return ImageFont.truetype(str(path), size)
    return ImageFont.truetype("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf", size)


def schema_from(database: Path) -> tuple[list[dict], list[dict]]:
    connection = sqlite3.connect(f"file:{database.as_posix()}?mode=ro", uri=True)
    connection.row_factory = sqlite3.Row
    tables = [
        row[0]
        for row in connection.execute(
            "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
        )
    ]
    table_info = []
    relationships = []
    for table in tables:
        quoted = table.replace('"', '""')
        columns = [dict(row) for row in connection.execute(f'PRAGMA table_info("{quoted}")')]
        foreign_keys = [dict(row) for row in connection.execute(f'PRAGMA foreign_key_list("{quoted}")')]
        for key in foreign_keys:
            relationships.append(
                {
                    "from_table": table,
                    "from_column": key["from"],
                    "to_table": key["table"],
                    "to_column": key["to"],
                    "on_delete": key["on_delete"],
                }
            )
        table_info.append({"name": table, "columns": columns, "foreign_keys": foreign_keys})
    connection.close()
    return table_info, relationships


def draw_table_screenshot(table: dict, output: Path) -> None:
    widths = [470, 300, 150, 510, 300]
    headings = ["COLUMN", "TYPE", "NULL", "KEY", "DEFAULT"]
    row_height = 66
    top = 196
    height = top + row_height * (len(table["columns"]) + 1) + 74
    width = sum(widths)
    image = Image.new("RGB", (width, height), WHITE)
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((14, 14, width - 14, height - 14), radius=24, fill=WHITE, outline=GRID, width=3)
    draw.rounded_rectangle((14, 14, width - 14, 148), radius=24, fill=NAVY)
    draw.rectangle((14, 110, width - 14, 148), fill=NAVY)
    draw.text((44, 34), table["name"], font=font(48, True), fill=WHITE)
    draw.text((width - 44, 53), f"{len(table['columns'])} columns  |  SQLite table schema", font=font(23), fill=(218, 233, 248), anchor="ra")
    draw.text((44, 164), "Generated from the SQLAlchemy model definitions", font=font(22), fill=MUTED)

    x_positions = [14]
    for cell_width in widths:
        x_positions.append(x_positions[-1] + cell_width)
    draw.rectangle((14, top, width - 14, top + row_height), fill=PALE_BLUE)
    for index, heading in enumerate(headings):
        draw.text((x_positions[index] + 18, top + 18), heading, font=font(21, True), fill=NAVY)

    fk_by_column = {key["from"]: key for key in table["foreign_keys"]}
    for row_index, column in enumerate(table["columns"]):
        y0 = top + row_height * (row_index + 1)
        y1 = y0 + row_height
        draw.rectangle((14, y0, width - 14, y1), fill=WHITE if row_index % 2 == 0 else ALT)
        key_labels = []
        if column["pk"]:
            key_labels.append("PK")
        if column["name"] in fk_by_column:
            key = fk_by_column[column["name"]]
            key_labels.append(f"FK → {key['table']}.{key['to']}")
        values = [
            column["name"],
            column["type"] or "(unspecified)",
            "NO" if column["notnull"] or column["pk"] else "YES",
            " · ".join(key_labels) or "—",
            str(column["dflt_value"]) if column["dflt_value"] is not None else "—",
        ]
        for index, value in enumerate(values):
            draw.text((x_positions[index] + 18, y0 + 18), value, font=font(21, index == 0), fill=INK)
        draw.line((14, y1, width - 14, y1), fill=GRID, width=1)
    for x in x_positions[1:-1]:
        draw.line((x, top, x, height - 74), fill=GRID, width=1)
    draw.text((32, height - 57), f"{len(table['columns'])} columns  ·  {len(table['foreign_keys'])} foreign keys", font=font(19), fill=MUTED)
    image.save(output, optimize=True)


def draw_erd(tables: list[dict], relationships: list[dict], output: Path) -> None:
    # The layout groups user profiles at left, scholarship data at right, and
    # submission/history tables below the shared user entity.
    positions = {
        "users": (1020, 160, 800, 425),
        "student_profiles": (40, 760, 830, 640),
        "providers": (2130, 160, 830, 425),
        "scholarships": (2130, 760, 830, 790),
        "applications": (1020, 820, 800, 570),
        "saved_scholarships": (40, 1570, 830, 330),
        "application_status_history": (1020, 1570, 800, 510),
    }
    canvas = Image.new("RGB", (3000, 2260), (239, 245, 250))
    draw = ImageDraw.Draw(canvas)
    draw.rounded_rectangle((24, 22, 2976, 128), radius=24, fill=NAVY)
    draw.text((62, 42), "Smart Scholarships — Database ERD", font=font(48, True), fill=WHITE)
    draw.text((2935, 64), "7 tables  ·  derived from the project schema", font=font(23), fill=(218, 233, 248), anchor="ra")

    # Draw FK connections first, then table cards over the line endpoints.
    for relation in relationships:
        if relation["from_table"] not in positions or relation["to_table"] not in positions:
            continue
        sx, sy, sw, sh = positions[relation["from_table"]]
        tx, ty, tw, th = positions[relation["to_table"]]
        sc = (sx + sw / 2, sy + sh / 2)
        tc = (tx + tw / 2, ty + th / 2)
        # Short, readable orthogonal connections in this fixed documentation layout.
        if relation["from_table"] == "providers" and relation["to_table"] == "users":
            points = [(sx, sy + sh * .48), (tx + tw, ty + th * .48)]
        elif relation["from_table"] == "scholarships" and relation["to_table"] == "providers":
            points = [(sx + sw * .5, sy), (tx + tw * .5, ty + th)]
        elif relation["from_table"] == "applications" and relation["to_table"] == "users":
            points = [(sx + sw * .5, sy), (tx + tw * .5, ty + th)]
        elif relation["from_table"] == "applications" and relation["to_table"] == "scholarships":
            points = [(sx + sw, sy + sh * .38), (tx, ty + th * .45)]
        elif relation["from_table"] == "application_status_history" and relation["to_table"] == "applications":
            points = [(sx + sw * .5, sy), (tx + tw * .5, ty + th)]
        elif relation["from_table"] == "application_status_history" and relation["to_table"] == "users":
            points = [(sx + sw, sy + sh * .48), (1970, sy + sh * .48), (1970, 590), (tx + tw, 590)]
        elif relation["from_table"] == "student_profiles" and relation["to_table"] == "users":
            points = [(sx + sw, sy + sh * .35), (930, sy + sh * .35), (930, ty + th * .7), (tx, ty + th * .7)]
        elif relation["from_table"] == "saved_scholarships" and relation["to_table"] == "users":
            points = [(sx + sw, sy + sh * .4), (930, sy + sh * .4), (930, 250), (tx, 250)]
        elif relation["from_table"] == "saved_scholarships" and relation["to_table"] == "scholarships":
            points = [(sx + sw, sy + sh * .8), (920, sy + sh * .8), (920, 2185), (2085, 2185), (2085, ty + th * .8), (tx, ty + th * .8)]
        else:
            # General nearest-center line for an added foreign key/table.
            points = [sc, tc]
        draw.line(points, fill=BLUE, width=6, joint="curve")

    for table in tables:
        name = table["name"]
        if name not in positions:
            continue
        x, y, w, _max_h = positions[name]
        row_h = 42
        h = 104 + len(table["columns"]) * row_h
        draw.rounded_rectangle((x, y, x + w, y + h), radius=18, fill=WHITE, outline=NAVY, width=4)
        draw.rounded_rectangle((x, y, x + w, y + 76), radius=18, fill=PALE_BLUE)
        draw.rectangle((x, y + 48, x + w, y + 76), fill=PALE_BLUE)
        draw.text((x + 24, y + 17), name, font=font(31, True), fill=NAVY)
        draw.text((x + w - 22, y + 28), f"{len(table['columns'])} columns", font=font(18), fill=MUTED, anchor="ra")
        for row_index, column in enumerate(table["columns"]):
            row_y = y + 87 + row_index * row_h
            tags = []
            if column["pk"]:
                tags.append("PK")
            fk = next((key for key in table["foreign_keys"] if key["from"] == column["name"]), None)
            if fk:
                tags.append("FK")
            key_text = f"  [{'/'.join(tags)}]" if tags else ""
            draw.text((x + 24, row_y), f"{column['name']}{key_text}", font=font(19, bool(tags)), fill=INK)
            draw.text((x + w - 22, row_y), column["type"] or "TEXT", font=font(17), fill=MUTED, anchor="ra")
            draw.line((x + 18, row_y + 31, x + w - 18, row_y + 31), fill=GRID, width=1)

    # Relationship key and provenance footer.
    footer_y = 2188
    draw.rounded_rectangle((40, footer_y, 2960, 2240), radius=12, fill=WHITE, outline=GRID, width=2)
    draw.text((62, footer_y + 13), "Solid line = foreign key relation  ·  PK = primary key  ·  FK = foreign key  ·  The image is derived from the SQLite schema file.", font=font(19), fill=INK)
    canvas.save(output, optimize=True)


def main() -> None:
    database = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else DEFAULT_DATABASE
    if not database.exists():
        raise SystemExit(f"SQLite schema file not found: {database}")
    SCREENSHOTS.mkdir(parents=True, exist_ok=True)
    tables, relationships = schema_from(database)
    if not tables:
        raise SystemExit("The SQLite file contains no application tables.")
    for table in tables:
        draw_table_screenshot(table, SCREENSHOTS / f"table-{table['name']}.png")
    draw_erd(tables, relationships, SCREENSHOTS / "erd.png")
    print(f"Rendered {len(tables)} table screenshots and one ERD to {SCREENSHOTS}")


if __name__ == "__main__":
    main()
