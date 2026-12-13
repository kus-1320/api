import express from 'express'
import mysql from 'mysql2/promise'


const db =  mysql.createPool({
  host: "localhost",
  user: "root",
  database: "exzamen4",
  password: "1234"
});


const app = express()

app.get('/orders' , async(req,res)=>{

const {status , user_id} = req.query
const statuses = ['new' , 'paid' , 'shipped','done', 'cancelled']

try{

const [rows] = await db.query(
`SELECT orders.id  AS order_id,
TRIM(CONCAT_WS(' ' , users.last_name, users.first_name, NULLIF(users.middle_name ,' '))) AS customer,
CASE orders.status
WHEN 'new' THEN 'Новый'  
WHEN 'paid' THEN 'Оплачен'
WHEN 'shipped' THEN 'Отправлен'
WHEN 'done' THEN 'Завершён'
WHEN 'cancelled' THEN 'Отменён'
END AS status,
DATE_FORMAT(orders.created_at , '%d.%m.%Y') AS created_at,
CONCAT('г. ' ,users.city  , ', ул. ' ,users.street  , ', д. ' , users.house , IF( users.flat > '' , CONCAT(', кв. ' ,users.flat ), '')) AS address ,
COUNT(order_items.id) AS items_count,
CONCAT(CAST(SUM(order_items.quantity * products.price) AS DECIMAL(10,2)), '') AS total,
JSON_ARRAYAGG(
JSON_OBJECT(
'title' ,  products.title, 'quantity' ,  order_items.quantity , 'price' , CONCAT(CAST(products.price AS DECIMAL(10,2)), '')
)

) AS items
FROM orders 
JOIN users ON users.id = orders.user_id
JOIN order_items ON orders.id = order_items.order_id
JOIN products ON products.id = order_items.product_id
WHERE (? IS NULL OR orders.status= ?) AND (? IS NULL OR orders.user_id= ?) 
GROUP BY orders.id , users.last_name, users.first_name, users.middle_name , orders.status,orders.created_at,
users.city  , users.street  , users.house , users.flat 
ORDER BY orders.id ;
` ,
[status ?? null ,status ?? null , user_id ?? null , user_id ?? null]

)

}catch(error){
    console.log(error)
    return res.status(500).json({error: 'недоступна база данных'})
}

})

app.listen(3000, function(){ console.log("Сервер запущен по адресу http://localhost:3000")});

