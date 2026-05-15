import amqp from 'amqplib';

let channel: amqp.Channel;
export const connectRabbitMQ = async () => {
    try {
        const connection = await amqp.connect({
            protocol: 'amqp',
            hostname: process.env.RABBITMQ_HOST,
            port: parseInt(process.env.RABBITMQ_PORT || '5672'),
            username: process.env.RABBITMQ_USER,
            password: process.env.RABBITMQ_PASSWORD,
        });
        channel = await connection.createChannel();
        console.log('✔✔✔✔✔✔✔Connected to RabbitMQ');
    }
    catch (error) {        
        console.error('Failed to connect to RabbitMQ', error);
    }
}


export const publishToQueue = async (queueName: string, message: any) => {
    if (!channel) {
        console.log('RabbitMQ channel is not initialized');
        return;
    }

    console.log("Inside publishToQueue function")
    await channel.assertQueue(queueName, { durable: true });
    channel.sendToQueue(queueName, Buffer.from(JSON.stringify(message)), { persistent: true });
    console.log(`Message sent to queue: ${queueName}`);
};