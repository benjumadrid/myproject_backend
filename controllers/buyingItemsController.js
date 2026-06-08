import db from "../db.js";

export const getAllItems = async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM buying_items ORDER BY id DESC");
    res.json(rows);
  } catch (err) {
    console.error("Error fetching items:", err);
    res.status(500).json({ message: "Error fetching items" });
  }
};

export const getItemsByName = async (req, res) => {
  try {
    const search = req.query.name || "";
    const [rows] = await db.query(
      "SELECT * FROM buying_items WHERE LOWER(item_name) LIKE LOWER(?)",
      [`%${search}%`]
    );
    res.json(rows);
  } catch (err) {
    console.error("Error searching items:", err);
    res.status(500).json({ message: "Error searching items" });
  }
};

export const createItem = async (req, res) => {
  try {
    const {
      item_name,
      measurement_type = "pocket",
      quantity,
      unit_per_pocket,
      price_per_unit,
      price,
      taxi_fee,
      notes,
      purchased_date,
    } = req.body;

    const qty = parseFloat(quantity) || 0;
    const perUnit = parseFloat(price_per_unit) || 0;
    const taxi = parseFloat(taxi_fee) || 0;
    const total_price = qty * perUnit + taxi;

    // ✅ piece and kg both track stock directly as qty, no unit_per_pocket multiplication
    const isSimple = measurement_type === "kg" || measurement_type === "piece";
    const unitPocket = isSimple ? 1 : parseFloat(unit_per_pocket) || 1;
    const stock_units = isSimple ? qty : qty * unitPocket;

    const [result] = await db.query(
      `INSERT INTO buying_items
       (item_name, measurement_type, quantity, quantity_available, unit_per_pocket, stock_units, price, taxi_fee, total_price, notes, purchased_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        item_name,
        measurement_type,
        qty,
        qty,
        unitPocket,
        stock_units,
        perUnit,
        taxi,
        total_price,
        notes || "",
        purchased_date,
      ]
    );

    res.json({
      id: result.insertId,
      message: "✅ Item added successfully",
      measurement_type,
      stock_units,
      quantity_available: qty,
      unit_per_pocket: unitPocket,
      price_per_unit: perUnit,
      total_price,
    });
  } catch (err) {
    console.error("Error creating item:", err);
    res.status(500).json({ message: "Error creating item" });
  }
};

export const updateItem = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      item_name,
      measurement_type = "pocket",
      quantity,
      unit_per_pocket,
      price_per_unit,
      taxi_fee,
      notes,
    } = req.body;

    const qty = parseFloat(quantity) || 0;
    const perUnit = parseFloat(price_per_unit) || 0;
    const taxi = parseFloat(taxi_fee) || 0;
    const total_price = qty * perUnit + taxi;

    // ✅ same fix here
    const isSimple = measurement_type === "kg" || measurement_type === "piece";
    const unitPocket = isSimple ? 1 : parseFloat(unit_per_pocket) || 1;
    const stock_units = isSimple ? qty : qty * unitPocket;

    const [result] = await db.query(
      `UPDATE buying_items 
       SET item_name=?, measurement_type=?, quantity=?, unit_per_pocket=?, stock_units=?, price=?, taxi_fee=?, total_price=?, notes=?
       WHERE id=?`,
      [
        item_name,
        measurement_type,
        qty,
        unitPocket,
        stock_units,
        perUnit,
        taxi,
        total_price,
        notes || "",
        id,
      ]
    );

    if (result.affectedRows === 0)
      return res.status(404).json({ message: "Item not found" });

    res.json({
      message: "✅ Item updated successfully",
      measurement_type,
      stock_units,
      unit_per_pocket: unitPocket,
      price_per_unit: perUnit,
      total_price,
    });
  } catch (err) {
    console.error("Error updating item:", err);
    res.status(500).json({ message: "Error updating item" });
  }
};

export const deleteItem = async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await db.query("DELETE FROM buying_items WHERE id = ?", [id]);
    if (result.affectedRows === 0)
      return res.status(404).json({ message: "Item not found" });
    res.json({ message: "✅ Item deleted successfully" });
  } catch (err) {
    console.error("Error deleting item:", err);
    res.status(500).json({ message: "Error deleting item" });
  }
};