import React from 'react'
import { AlertDialog, Center, Button } from 'native-base'

const Confirm = ({variables, setVariables, title, message, color, btnCancel, btnConfirm, func}) => {

    const cancelRef = React.useRef(null)

    const handleClose = () => {
        setVariables(prev => ({
            ...prev,
            confirm: false
        }))
    }

    return (
        <Center>
            <AlertDialog leastDestructiveRef={cancelRef} isOpen={variables.confirm} onClose={handleClose}>
                <AlertDialog.Content>
                    <AlertDialog.Header>
                        {title}
                    </AlertDialog.Header>
                    <AlertDialog.Body>
                        {message}
                    </AlertDialog.Body>
                    <AlertDialog.Footer>
                        <Button.Group space={2}>
                            <Button variant="unstyled" colorScheme="coolGray" onPress={handleClose} ref={cancelRef}>
                                {btnCancel}
                            </Button>
                            <Button bg={color} onPress={func}>
                                {btnConfirm}
                            </Button>
                        </Button.Group>
                    </AlertDialog.Footer>
                </AlertDialog.Content>
            </AlertDialog>
        </Center>
    )
}

export default Confirm