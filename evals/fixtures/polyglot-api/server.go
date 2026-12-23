package main

import (
	"fmt"
	"log"
	"net/http"
)

func getOrder(id string) string {
	return fmt.Sprintf("SELECT * FROM orders WHERE id = %s", id)
}

func main() {
	log.Fatal(http.ListenAndServe(":8080", nil))
}
