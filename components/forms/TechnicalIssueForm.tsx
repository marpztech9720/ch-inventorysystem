
import React from 'react';
import { Card, Button, Input } from '../ui/common';

const TechnicalIssueForm: React.FC = () => {
    return (
        <div>
            <h1 className="text-3xl font-bold text-cyan-300 tracking-wider mb-6">Report Technical Issue</h1>
            <Card>
                <form className="space-y-4">
                    <Input label="Your Name" type="text" placeholder="Enter your name" required />
                    <Input label="Item/Package with Issue" type="text" placeholder="e.g., Package 1, Thermal Printer" required />
                     <div>
                        <label htmlFor="description" className="block text-sm font-medium text-cyan-300 mb-1">Description of Issue</label>
                        <textarea
                            id="description"
                            rows={4}
                            className="w-full bg-gray-800 border-2 border-gray-600 rounded-md p-2 text-gray-100 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-all duration-300"
                            placeholder="Please provide a detailed description of the problem..."
                            required
                        ></textarea>
                    </div>
                    <Button type="submit" className="w-full">Submit Report</Button>
                </form>
            </Card>
        </div>
    );
};

export default TechnicalIssueForm;
