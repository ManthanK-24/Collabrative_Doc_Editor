import React, { useCallback, useEffect, useState } from 'react'
import Quill from "quill";
import "quill/dist/quill.snow.css"
import { io } from 'socket.io-client'
import { useParams } from 'react-router-dom';

const SAVE_INTERVAL_MS = 2000
const TOOLBAR_OPTIONS = [
    [{ header: [1, 2, 3, 4, 5, 6, false] }],
    [{ font: [] }],
    [{ list: "ordered" }, { list: "bullet" }],
    ["bold", "italic", "underline"],
    [{ color: [] }, { background: [] }],
    [{ script: "sub" }, { script: "super" }],
    [{ align: [] }],
    ["image", "blackquote", "code-block"],
    ["clean"],
]

export default function TextEditor() {
    const { id: documentId } = useParams()
    const [socket, setSocket] = useState()
    const [quill, setQuill] = useState()
    console.log(documentId)

    useEffect(() => {
        console.log('first UE', socket, quill)

        const s = io("http://localhost:8000")
        setSocket(s)
        console.log('socket setted', socket)
        return () => {
            s.disconnect()
        }
    }, [])
    useEffect(() => {
        if (socket == null || quill == null) return

        const interval = setInterval(() => {
            socket.emit("save-document", quill.getContents())
        }, SAVE_INTERVAL_MS)

        return () => {
            clearInterval(interval)
        }
    }, [socket, quill])

    useEffect(() => {
        if (socket == null || quill == null) return;

        socket.once("load-document", document => {
            quill.setContents(document)
            quill.enable()
        })

        socket.emit('get-document', documentId)

    }, [socket, quill, documentId])

    useEffect(() => {
        // to run whenever socket changes
        console.log('second UE', socket, quill)
        if (socket == null || quill == null) return

        const handler = (delta) => {
            quill.updateContents(delta)
        }

        socket.on("receive-changes", handler)

        return () => {
            socket.off("receive-changes", handler)
        }
    }, [socket, quill])
    useEffect(() => {
        // to run whenever quill changes
        console.log('third UE', socket, quill)
        if (socket == null || quill == null) return

        const handler = (delta, oldDelta, source) => {
            // here if changes are not from user we return
            // because we don't want the changes other than user to reflect
            console.log(delta)
            console.log(oldDelta)
            console.log(source)
            if (source !== 'user') return

            socket.emit("send-changes", delta)
        }

        quill.on("text-change", handler)

        return () => {
            quill.off("text-change", handler)
        }
    }, [socket, quill])

    const wrapperRef = useCallback(wrapper => {
        if (wrapper == null) return
        wrapper.innerHTML = ""
        const editor = document.createElement("div")
        wrapper.append(editor)
        const q = new Quill(editor, {
            theme: "snow", modules: {
                toolbar: TOOLBAR_OPTIONS
            }
        })
        q.disable()
        q.setText('Loading...')
        setQuill(q)

    }, [])
    return (
        <div className="container" ref={wrapperRef}>
            Text Editor
        </div>
    )
}
