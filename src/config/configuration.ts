export default () => ({
  defaultStockPrice: parseFloat(process.env.DEFAULT_STOCK_PRICE || '100'),
  quantityDecimalPlaces: parseInt(
    process.env.QUANTITY_DECIMAL_PLACES || '3',
    10,
  ),
  port: parseInt(process.env.PORT || '3000', 10),
});
