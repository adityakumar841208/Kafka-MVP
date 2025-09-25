import { Kafka } from "kafkajs";

const kafka = new Kafka({
  clientId: "my-app",
  brokers: ["localhost:9092"], // matches docker-compose
});

// Producer
const producer = kafka.producer();

// Consumer
const consumer = kafka.consumer({ groupId: "notification-group" });

export { kafka, producer, consumer };
