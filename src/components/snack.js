import { Center, Stack, Alert, VStack, HStack, Text, PresenceTransition, Collapse } from 'native-base'

const Snack = ({ message, status, open }) => {
    return (
        <Collapse isOpen={open}>
            <PresenceTransition visible={open} 
                initial={{
                    opacity: 0,
                    scale: 0
                }} 
                animate={{
                    opacity: 1,
                    scale: 1,
                    transition: {
                        duration: 250
                    }
                }}
                style={{
                    marginBottom: 10
                }}
            >
                <Center>
                    <Stack space={3} w="100%" maxW="600" mt={2}>
                        <Alert w="100%" status={status} variant={"top-accent"}>
                            <VStack space={2} flexShrink={1} w="100%">
                                <HStack flexShrink={1} space={2} justifyContent="space-between">
                                    <HStack space={2} flexShrink={1}>
                                        <Alert.Icon mt="1" />
                                        <Text fontSize="md" color="coolGray.800">
                                            {message}
                                        </Text>
                                    </HStack>
                                </HStack>
                            </VStack>
                        </Alert>
                    </Stack>
                </Center>
            </PresenceTransition>
        </Collapse>
    )
}

export default Snack